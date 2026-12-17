import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BookingSource, PaymentProvider, Prisma, Room } from '@prisma/client';
import { randomUUID } from 'crypto';
import {
  BOOKING_CODE_PREFIX,
  MAX_DURATION_HOURS,
  MIN_DURATION_HOURS,
  LATE_CANCELLATION_HOURS,
} from '../common/business.constants';
import { fullName } from '../common/phone.util';
import { addDays, diffDays, formatHour, isDateKey, nowInZone, zonedTimeToUtc } from '../common/time.util';
import { BookingWithRelations } from '../common/types';
import { AppConfigService } from '../config/app-config.service';
import { PricingService, Quote } from '../pricing/pricing.service';
import { PrismaService } from '../prisma/prisma.service';
import { RoomsService } from '../rooms/rooms.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../whatsapp/notifications.service';
import { SettingsService } from '../content/settings.service';
import { BookingFilters, bookingWhere } from './booking-filters';

export type SlotStatus = 'available' | 'booked' | 'past' | 'closing' | 'closed';

export interface CreateBookingInput {
  roomRef: string;
  date: string;
  startHour: number;
  durationHours: number;
  clubRental?: boolean;
  /** Required for web/WhatsApp; optional for staff walk-ins */
  phone?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  source: BookingSource;
  /** Send the WhatsApp ticket (the bot sends its own, so it passes false). */
  notify?: boolean;
  /** Staff walk-in: the hour already in progress may still be booked. */
  allowCurrentHour?: boolean;
  /**
   * Online payment. With `holdUntil` the booking starts as PENDING and only holds
   * its slot until then; a free booking (total 0) is confirmed straight away.
   */
  payment?: { provider: PaymentProvider; currency: string; holdUntil?: Date };
}

const INCLUDE = { room: true, user: true } as const;

/** Most rows the un-paged admin list returns */
const LIST_LIMIT = 500;

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rooms: RoomsService,
    private readonly users: UsersService,
    private readonly pricing: PricingService,
    private readonly notifications: NotificationsService,
    private readonly config: AppConfigService,
    private readonly settings: SettingsService,
  ) {}

  /* ------------------------------------------------------------------ */
  /* Availability                                                        */
  /* ------------------------------------------------------------------ */

  today(): string {
    return nowInZone(this.config.timeZone).dateKey;
  }

  /** Validates that a date is bookable (not past, within the advance window). */
  assertBookableDate(date: string) {
    if (!isDateKey(date)) throw new BadRequestException('date must be a valid YYYY-MM-DD date');
    const today = this.today();
    const ahead = diffDays(today, date);
    if (ahead < 0) throw new BadRequestException('That date has already passed.');
    if (ahead > this.config.maxAdvanceDays) {
      throw new BadRequestException(`Bookings open ${this.config.maxAdvanceDays} days in advance.`);
    }
  }

  /** Every hour already taken in a room on a date: confirmed bookings, plus slots held while a guest is paying. */
  async bookedHours(roomId: string, date: string, db: Prisma.TransactionClient | PrismaService = this.prisma): Promise<Set<number>> {
    const rows = await db.booking.findMany({
      where: {
        roomId,
        bookingDate: date,
        OR: [{ status: 'CONFIRMED' }, { status: 'PENDING', paymentExpiresAt: { gt: new Date() } }],
      },
      select: { startHour: true, durationHours: true },
    });
    const taken = new Set<number>();
    for (const r of rows) for (let h = r.startHour; h < r.startHour + r.durationHours; h++) taken.add(h);
    return taken;
  }

  /** Status of a single start hour for a given duration. */
  slotStatus(date: string, startHour: number, durationHours: number, booked: Set<number>, allowCurrentHour = false): SlotStatus | 'conflict' {
    const now = nowInZone(this.config.timeZone);
    const passed = allowCurrentHour ? startHour < now.hour : startHour <= now.hour;
    if (date < now.dateKey || (date === now.dateKey && passed)) return 'past';
    const hours = this.settings.hoursFor(date);
    if (hours.closed) return 'closed';
    if (booked.has(startHour)) return 'booked';
    if (startHour < hours.open || startHour > hours.lastStart || startHour + durationHours > hours.close) return 'closing';
    for (let h = startHour; h < startHour + durationHours; h++) if (booked.has(h)) return 'conflict';
    return 'available';
  }

  /** Booking lengths a room allows, e.g. [1, 2, 3]. */
  roomDurations(room: Room): number[] {
    const min = Math.max(MIN_DURATION_HOURS, room.minDurationHours);
    const max = Math.min(MAX_DURATION_HOURS, Math.max(min, room.maxDurationHours));
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  }

  /** GET /api/availability — hourly slots for one room + date, within that day's opening hours. */
  async availability(roomRef: string, date: string) {
    this.assertBookableDate(date);
    const room = await this.rooms.resolve(roomRef);
    const booked = await this.bookedHours(room.id, date);
    const hours = this.settings.hoursFor(date);
    const durations = this.roomDurations(room);
    const slots = [];
    for (let hour = hours.closed ? 0 : hours.open; !hours.closed && hour <= hours.lastStart; hour++) {
      const status = this.slotStatus(date, hour, durations[0], booked) as SlotStatus;
      const maxDuration = durations.filter((d) => this.slotStatus(date, hour, d, booked) === 'available').reduce((m, d) => Math.max(m, d), 0);
      slots.push({
        hour,
        label: formatHour(hour),
        available: status === 'available',
        status,
        band: this.pricing.rateBand(hour),
        maxDuration,
      });
    }
    return {
      room: this.rooms.serialize(room),
      date,
      timeZone: this.config.timeZone,
      closed: hours.closed,
      openHour: hours.open,
      lastStartHour: hours.lastStart,
      closeHour: hours.close,
      durations,
      bookedHours: [...booked].sort((a, b) => a - b),
      slots,
    };
  }

  /** Start hours that can be booked for at least `minDuration` hours. */
  async availableStartHours(room: Room, date: string, minDuration = 1): Promise<number[]> {
    const booked = await this.bookedHours(room.id, date);
    const out: number[] = [];
    const hours = this.settings.hoursFor(date);
    if (hours.closed) return out;
    const shortest = Math.max(minDuration, this.roomDurations(room)[0]);
    for (let h = hours.open; h <= hours.lastStart; h++) if (this.slotStatus(date, h, shortest, booked) === 'available') out.push(h);
    return out;
  }

  /** Durations (within the room's min/max) that fit from a start hour. */
  async availableDurations(room: Room, date: string, startHour: number): Promise<number[]> {
    const booked = await this.bookedHours(room.id, date);
    return this.roomDurations(room).filter((d) => this.slotStatus(date, startHour, d, booked) === 'available');
  }

  /* ------------------------------------------------------------------ */
  /* Pricing                                                             */
  /* ------------------------------------------------------------------ */

  async quote(input: { roomRef: string; startHour: number; durationHours: number; clubRental?: boolean; phone?: string }) {
    const room = await this.rooms.resolve(input.roomRef);
    let isMember = false;
    if (input.phone) {
      const user = await this.users.findByPhone(input.phone);
      isMember = !!(user && (await this.users.getActiveMembership(user.id)));
    }
    const quote = this.pricing.quote({
      hourlyRate: room.hourlyRate,
      peakRate: room.peakRate,
      startHour: input.startHour,
      durationHours: input.durationHours,
      clubRental: !!input.clubRental,
      isMember,
    });
    return { room: this.rooms.serialize(room), isMember, ...quote };
  }

  /* ------------------------------------------------------------------ */
  /* Create                                                              */
  /* ------------------------------------------------------------------ */

  /**
   * Creates a booking atomically. A per-room/per-date advisory lock inside
   * the transaction serialises concurrent attempts, so two guests (web or
   * WhatsApp) can never get overlapping hours — the loser receives 409.
   */
  async create(input: CreateBookingInput): Promise<{ booking: BookingWithRelations; quote: Quote }> {
    this.assertBookableDate(input.date);
    const room = await this.rooms.resolve(input.roomRef);
    const allowed = this.roomDurations(room);
    if (!allowed.includes(input.durationHours)) {
      throw new BadRequestException(
        allowed.length === 1
          ? `${room.name} is booked in ${allowed[0]}-hour sessions.`
          : `${room.name} can be booked for ${allowed[0]}–${allowed[allowed.length - 1]} hours.`,
      );
    }

    const { firstName, lastName } = input;

    const result = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${room.id}:${input.date}`}))`;

        const booked = await this.bookedHours(room.id, input.date, tx);
        const status = this.slotStatus(input.date, input.startHour, input.durationHours, booked, input.allowCurrentHour);
        if (status === 'booked' || status === 'conflict') {
          throw new ConflictException('That time was just taken. Please pick another slot.');
        }
        if (status === 'past') throw new BadRequestException('That start time has already passed.');
        if (status === 'closed') throw new BadRequestException('We are closed on that day. Please choose another date.');
        if (status === 'closing') {
          const h = this.settings.hoursFor(input.date);
          throw new BadRequestException(`Bookings run ${formatHour(h.open)} – ${formatHour(h.close)} that day. Please choose an earlier time or shorter duration.`);
        }

        let user;
        if (input.phone) {
          const existing = await this.users.findByPhone(input.phone, tx);
          if (!existing && !firstName) throw new BadRequestException('Please add a name for the booking.');
          user = await this.users.upsertByPhone({ phone: input.phone, firstName, lastName, email: input.email }, tx);
        } else {
          if (input.source !== 'WALK_IN') throw new BadRequestException('A WhatsApp number is required.');
          if (!firstName) throw new BadRequestException('Please add a name for the booking.');
          const emailTaken = input.email ? await tx.user.findUnique({ where: { email: input.email.toLowerCase() } }) : null;
          user = await this.users.createGuest({ firstName, lastName, email: emailTaken ? undefined : input.email }, tx);
        }
        const membership = await this.users.getActiveMembership(user.id, tx);

        const quote = this.pricing.quote({
          hourlyRate: room.hourlyRate,
          peakRate: room.peakRate,
          startHour: input.startHour,
          durationHours: input.durationHours,
          clubRental: !!input.clubRental,
          isMember: !!membership,
        });

        const hold = input.payment?.holdUntil && quote.totalAmount > 0 ? input.payment.holdUntil : null;
        const draft = await tx.booking.create({
          data: {
            bookingCode: `TMP-${randomUUID()}`,
            userId: user.id,
            roomId: room.id,
            bookingDate: input.date,
            startHour: input.startHour,
            durationHours: input.durationHours,
            clubRental: !!input.clubRental,
            subtotal: quote.subtotal,
            discountAmount: quote.discountAmount,
            totalAmount: quote.totalAmount,
            membershipApplied: quote.membershipApplied,
            source: input.source,
            ...(input.payment ? { paymentProvider: input.payment.provider, paymentCurrency: input.payment.currency } : {}),
            ...(hold ? { status: 'PENDING' as const, paymentStatus: 'PENDING' as const, paymentExpiresAt: hold } : {}),
          },
        });
        const booking = await tx.booking.update({
          where: { id: draft.id },
          data: { bookingCode: `${BOOKING_CODE_PREFIX}-${1000 + draft.seq}` },
          include: INCLUDE,
        });
        return { booking, quote };
      },
      { timeout: 15_000 },
    );

    this.logger.log(`Booking ${result.booking.bookingCode} · ${room.slug} ${input.date} ${input.startHour}:00 ×${input.durationHours}h · ${input.source}`);
    // a PENDING booking gets its ticket once it is paid
    if (input.notify !== false && result.booking.status === 'CONFIRMED') {
      this.notifications.background(this.notifications.bookingConfirmed(result.booking), `confirmation ${result.booking.bookingCode}`);
    }
    return result;
  }

  /* ------------------------------------------------------------------ */
  /* Read                                                                */
  /* ------------------------------------------------------------------ */

  /** UTC instant at which a booking starts. */
  startsAt(b: { bookingDate: string; startHour: number }): Date {
    return zonedTimeToUtc(b.bookingDate, b.startHour, this.config.timeZone);
  }

  isUpcoming(b: { bookingDate: string; startHour: number; durationHours: number }): boolean {
    return zonedTimeToUtc(b.bookingDate, b.startHour + b.durationHours, this.config.timeZone).getTime() > Date.now();
  }

  /** GET /api/bookings/by-phone */
  async byPhone(phone: string) {
    const user = await this.users.findByPhone(phone);
    if (!user) {
      return { phone, user: null, membership: null, upcoming: [], past: [], lessons: [] };
    }
    const [bookings, membership, lessons] = await Promise.all([
      this.prisma.booking.findMany({
        where: { userId: user.id },
        include: INCLUDE,
        orderBy: [{ bookingDate: 'asc' }, { startHour: 'asc' }],
        take: 200,
      }),
      this.users.getActiveMembership(user.id),
      this.prisma.lessonInquiry.findMany({
        where: { phone, status: { not: 'CANCELLED' } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
    const upcoming = bookings.filter((b) => b.status === 'CONFIRMED' && this.isUpcoming(b));
    const past = bookings.filter((b) => b.status !== 'PENDING' && !upcoming.includes(b)).reverse();
    return {
      phone,
      user: { id: user.id, firstName: user.firstName, lastName: user.lastName, name: fullName(user), email: user.email },
      membership: membership
        ? { id: membership.id, planName: membership.planName, status: membership.status, startsAt: membership.startsAt, expiresAt: membership.expiresAt, pricePaid: membership.pricePaid }
        : null,
      upcoming: upcoming.map((b) => this.serialize(b)),
      past: past.map((b) => this.serialize(b)),
      lessons,
    };
  }

  async upcomingForUser(userId: string): Promise<BookingWithRelations[]> {
    const today = this.today();
    const rows = await this.prisma.booking.findMany({
      where: { userId, status: 'CONFIRMED', bookingDate: { gte: today } },
      include: INCLUDE,
      orderBy: [{ bookingDate: 'asc' }, { startHour: 'asc' }],
    });
    return rows.filter((b) => this.isUpcoming(b));
  }

  findByCode(bookingCode: string): Promise<BookingWithRelations | null> {
    return this.prisma.booking.findUnique({ where: { bookingCode: bookingCode.trim().toUpperCase() }, include: INCLUDE });
  }

  /** Hours remaining until a booking starts (negative once started). */
  hoursUntilStart(b: { bookingDate: string; startHour: number }): number {
    return (this.startsAt(b).getTime() - Date.now()) / 3_600_000;
  }

  isLateCancellation(b: { bookingDate: string; startHour: number }): boolean {
    return this.hoursUntilStart(b) < LATE_CANCELLATION_HOURS;
  }

  /* ------------------------------------------------------------------ */
  /* Cancel                                                              */
  /* ------------------------------------------------------------------ */

  /**
   * Cancels a booking. `phone` must match the booking's owner unless the
   * call comes from staff (`asAdmin`). Cancellations inside 3 hours of the
   * start are flagged `isLateCancellation` (1-hour charge may apply).
   */
  async cancel(bookingCode: string, opts: { phone?: string; asAdmin?: boolean; notify?: boolean }): Promise<BookingWithRelations> {
    const booking = await this.findByCode(bookingCode);
    if (!booking) throw new NotFoundException('Booking not found');
    if (!opts.asAdmin && booking.user.phone !== opts.phone) {
      throw new ForbiddenException('This booking belongs to a different WhatsApp number.');
    }
    if (booking.status === 'CANCELLED') return booking;
    if (!opts.asAdmin && this.hoursUntilStart(booking) <= 0) {
      throw new BadRequestException('This booking has already started and can no longer be cancelled online.');
    }

    const updated = await this.prisma.booking.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED', cancelledAt: new Date(), isLateCancellation: this.isLateCancellation(booking) },
      include: INCLUDE,
    });
    this.logger.log(`Booking ${updated.bookingCode} cancelled${updated.isLateCancellation ? ' (LATE)' : ''}`);
    if (opts.notify !== false) {
      this.notifications.background(this.notifications.bookingCancelled(updated), `cancellation ${updated.bookingCode}`);
    }
    return updated;
  }

  /* ------------------------------------------------------------------ */
  /* Admin                                                               */
  /* ------------------------------------------------------------------ */

  /** Filtered bookings as a plain list. */
  async list(filters: BookingFilters) {
    const rows = await this.sortedRows(filters, 0, LIST_LIMIT);
    return rows.map((b) => this.serialize(b));
  }

  /** One page of filtered bookings, with totals for every match (not just this page). */
  async listPage(filters: BookingFilters, page: number, pageSize: number) {
    const where = bookingWhere(filters);
    const [total, confirmed] = await Promise.all([
      this.prisma.booking.count({ where }),
      this.prisma.booking.aggregate({ where: { AND: [where, { status: 'CONFIRMED' }] }, _count: true, _sum: { totalAmount: true } }),
    ]);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(page, pages); // the last page can disappear after a cancellation
    const rows = await this.sortedRows(filters, (current - 1) * pageSize, pageSize);
    return {
      items: rows.map((b) => this.serialize(b)),
      page: current,
      pageSize,
      pages,
      summary: { total, confirmed: confirmed._count, revenue: confirmed._sum.totalAmount ?? 0 },
    };
  }

  /**
   * One day: by room, then time. Several days: today and later first (soonest at the
   * top), then past days (most recent at the top).
   */
  private async sortedRows(filters: BookingFilters, skip: number, take: number): Promise<BookingWithRelations[]> {
    const where = bookingWhere(filters);
    if (filters.date) {
      return this.prisma.booking.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ room: { sortOrder: 'asc' } }, { startHour: 'asc' }, { seq: 'asc' }],
        skip,
        take,
      });
    }
    const today = this.today();
    const upcoming: Prisma.BookingWhereInput = { AND: [where, { bookingDate: { gte: today } }] };
    const past: Prisma.BookingWhereInput = { AND: [where, { bookingDate: { lt: today } }] };
    const upcomingTotal = await this.prisma.booking.count({ where: upcoming });
    const first =
      skip < upcomingTotal
        ? await this.prisma.booking.findMany({
            where: upcoming,
            include: INCLUDE,
            orderBy: [{ bookingDate: 'asc' }, { startHour: 'asc' }, { seq: 'asc' }],
            skip,
            take,
          })
        : [];
    if (first.length >= take) return first;
    const rest = await this.prisma.booking.findMany({
      where: past,
      include: INCLUDE,
      orderBy: [{ bookingDate: 'desc' }, { startHour: 'desc' }, { seq: 'desc' }],
      skip: Math.max(0, skip - upcomingTotal),
      take: take - first.length,
    });
    return [...first, ...rest];
  }

  /** Window [today, today + n] in the business time zone. */
  dateWindow(days: number): string[] {
    const today = this.today();
    return Array.from({ length: days }, (_, i) => addDays(today, i));
  }

  /* ------------------------------------------------------------------ */
  /* Serialisation                                                       */
  /* ------------------------------------------------------------------ */

  serialize(b: BookingWithRelations) {
    return {
      id: b.id,
      bookingCode: b.bookingCode,
      roomId: b.room.id,
      roomSlug: b.room.slug,
      roomName: b.room.name,
      bookingDate: b.bookingDate,
      startHour: b.startHour,
      durationHours: b.durationHours,
      endHour: b.startHour + b.durationHours,
      clubRental: b.clubRental,
      subtotal: b.subtotal,
      discountAmount: b.discountAmount,
      totalAmount: b.totalAmount,
      membershipApplied: b.membershipApplied,
      status: b.status,
      source: b.source,
      reminderSent: b.reminderSent,
      isLateCancellation: b.isLateCancellation,
      cancelledAt: b.cancelledAt,
      paymentStatus: b.paymentStatus,
      paymentProvider: b.paymentProvider,
      paidAt: b.paidAt,
      startsAt: this.startsAt(b).toISOString(),
      guestName: fullName(b.user),
      phone: b.user.phone,
      createdAt: b.createdAt,
    };
  }
}
