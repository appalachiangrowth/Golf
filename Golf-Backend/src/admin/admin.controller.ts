import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { BookingSource, BookingStatus, LessonStatus, MembershipStatus, Role, User } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AdminAuthGuard, CurrentUser } from '../auth/auth.guards';
import { AdminCreateUserDto, AdminUpdateUserDto } from '../auth/dto';
import { PAYMENT_FILTERS, PaymentFilter } from '../bookings/booking-filters';
import { BookingsService } from '../bookings/bookings.service';
import { MAX_DURATION_HOURS, MIN_DURATION_HOURS } from '../common/business.constants';
import { splitName } from '../common/phone.util';
import { nowInZone } from '../common/time.util';
import { AppConfigService } from '../config/app-config.service';
import { DATE_KEY_PATTERN, IsWhatsappPhone, Trim } from '../common/validators';
import { LessonsService } from '../lessons/lessons.service';
import { MembershipsService } from '../memberships/memberships.service';
import { CheckoutService } from '../payments/checkout.service';
import { PrismaService } from '../prisma/prisma.service';
import { RoomsService } from '../rooms/rooms.service';
import { RemindersService } from '../whatsapp/reminders.service';
import { AdminUsersService } from './admin-users.service';

class LessonStatusDto {
  @IsEnum(LessonStatus)
  status: LessonStatus;
}

/** Blank values (`?status=`) count as "not set". */
class AdminBookingsQuery {
  /** Guest name, phone number or booking code */
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @Trim()
  @IsOptional()
  @Matches(DATE_KEY_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date?: string;

  @Trim()
  @IsOptional()
  @Matches(DATE_KEY_PATTERN, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom?: string;

  @Trim()
  @IsOptional()
  @Matches(DATE_KEY_PATTERN, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo?: string;

  @Trim()
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @Trim()
  @IsOptional()
  @IsUUID()
  roomId?: string;

  @Trim()
  @IsOptional()
  @IsEnum(BookingSource)
  source?: BookingSource;

  @Trim()
  @IsOptional()
  @IsIn(PAYMENT_FILTERS)
  paymentStatus?: PaymentFilter;

  /** Send `page` to get { items, page, pages, summary } instead of a plain list */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

class AdminListQuery {
  @IsOptional()
  @IsEnum(LessonStatus)
  lessonStatus?: LessonStatus;

  @IsOptional()
  @IsEnum(MembershipStatus)
  membershipStatus?: MembershipStatus;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}

class WalkInBookingDto {
  @IsString()
  roomId: string;

  @Matches(DATE_KEY_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  startHour: number;

  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_HOURS)
  @Max(MAX_DURATION_HOURS)
  durationHours: number;

  @IsOptional()
  @IsBoolean()
  clubRental?: boolean;

  @Trim()
  @IsString({ message: 'Guest name is required' })
  @MinLength(2, { message: 'Guest name is required' })
  @MaxLength(120)
  name: string;

  /** Optional — when given the guest is linked by WhatsApp number and receives the ticket */
  @IsOptional()
  @IsWhatsappPhone()
  phone?: string;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email?: string;

  /** WALK_IN (default) or a phone booking taken by staff (WEB) */
  @IsOptional()
  @IsIn(['WALK_IN', 'WEB'])
  source?: 'WALK_IN' | 'WEB';
}

class AdminMembershipDto {
  @IsWhatsappPhone()
  phone: string;

  @Trim()
  @IsEmail({}, { message: 'Please enter a valid email' })
  email: string;

  @Trim()
  @IsString()
  @MinLength(2, { message: 'Member name is required' })
  @MaxLength(120)
  name: string;
}

/**
 * Admin Panel API. Every route requires a JWT whose user has role ADMIN.
 */
@UseGuards(AdminAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
    private readonly checkout: CheckoutService,
    private readonly rooms: RoomsService,
    private readonly lessons: LessonsService,
    private readonly memberships: MembershipsService,
    private readonly users: AdminUsersService,
    private readonly reminders: RemindersService,
    private readonly config: AppConfigService,
  ) {}

  /* ---------------- Overview ---------------- */

  /** GET /api/admin/overview — headline numbers for the dashboard */
  @Get('overview')
  async overview() {
    const today = this.bookings.today();
    const week = this.bookings.dateWindow(7);
    const [todayAgg, weekCount, activeMembers, newLessons, accounts, rooms] = await Promise.all([
      this.prisma.booking.aggregate({ where: { bookingDate: today, status: 'CONFIRMED' }, _count: true, _sum: { totalAmount: true } }),
      this.prisma.booking.count({ where: { bookingDate: { in: week }, status: 'CONFIRMED' } }),
      this.prisma.membership.count({ where: { status: 'ACTIVE', expiresAt: { gt: new Date() } } }),
      this.prisma.lessonInquiry.count({ where: { status: 'NEW' } }),
      this.prisma.user.count({ where: { passwordHash: { not: null } } }),
      this.prisma.room.findMany({ select: { isActive: true } }),
    ]);
    return {
      today,
      /** current hour at the venue (BUSINESS_TIMEZONE) */
      currentHour: nowInZone(this.config.timeZone).hour,
      bookingsToday: todayAgg._count,
      revenueToday: todayAgg._sum.totalAmount ?? 0,
      bookingsNext7Days: weekCount,
      activeMembers,
      newLessonInquiries: newLessons,
      accounts,
      roomsActive: rooms.filter((r) => r.isActive).length,
      roomsTotal: rooms.length,
    };
  }

  /* ---------------- Bookings ---------------- */

  /**
   * GET /api/admin/bookings — search, date | dateFrom + dateTo, status, roomId, source, paymentStatus.
   * With `page`: one page plus totals, across all dates unless a date is given.
   * Without it: a plain list, for today unless another filter says otherwise.
   */
  @Get('bookings')
  listBookings(@Query() q: AdminBookingsQuery) {
    const { page, pageSize, ...filters } = q;
    if (page) return this.bookings.listPage(filters, page, pageSize ?? 50);
    const { date, dateFrom, dateTo, search, roomId, source, paymentStatus } = filters;
    const onlyToday = !(date || dateFrom || dateTo || search || roomId || source || paymentStatus);
    return this.bookings.list(onlyToday ? { ...filters, date: this.bookings.today() } : filters);
  }

  /** POST /api/admin/bookings — walk-in (or phone) booking created by staff */
  @Post('bookings')
  async walkIn(@Body() dto: WalkInBookingDto) {
    const { firstName, lastName } = splitName(dto.name);
    const { booking, quote } = await this.bookings.create({
      roomRef: dto.roomId,
      date: dto.date,
      startHour: dto.startHour,
      durationHours: dto.durationHours,
      clubRental: dto.clubRental,
      phone: dto.phone,
      email: dto.email,
      firstName,
      lastName,
      source: dto.source ?? 'WALK_IN',
      allowCurrentHour: true,
      notify: !!dto.phone,
    });
    return { booking: this.bookings.serialize(booking), pricing: quote };
  }

  /** PATCH /api/admin/bookings/:code/cancel — staff cancellation (no phone check) */
  @Patch('bookings/:code/cancel')
  @HttpCode(200)
  async cancelBooking(@Param('code') code: string) {
    await this.checkout.settleByCode(code); // closes a checkout the guest still has open
    return this.bookings.serialize(await this.bookings.cancel(code, { asAdmin: true }));
  }

  /* ---------------- Memberships ---------------- */

  /** GET /api/admin/memberships?membershipStatus=ACTIVE */
  @Get('memberships')
  listMemberships(@Query() q: AdminListQuery) {
    return this.memberships.listAll(q.membershipStatus);
  }

  /** POST /api/admin/memberships — activate a membership at the front desk */
  @Post('memberships')
  async activateMembership(@Body() dto: AdminMembershipDto) {
    const { membership, alreadyActive } = await this.memberships.activate({ phone: dto.phone, email: dto.email, ...splitName(dto.name) });
    return { membership: this.memberships.serialize(membership), alreadyActive };
  }

  /** PATCH /api/admin/memberships/:id/cancel */
  @Patch('memberships/:id/cancel')
  @HttpCode(200)
  cancelMembership(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.memberships.cancelById(id);
  }

  /* ---------------- Lessons ---------------- */

  /** GET /api/admin/lessons?lessonStatus=NEW */
  @Get('lessons')
  listLessons(@Query() q: AdminListQuery) {
    return this.lessons.list(q.lessonStatus);
  }

  /** PATCH /api/admin/lessons/:id/status  { status: "CONTACTED" } */
  @Patch('lessons/:id/status')
  @HttpCode(200)
  setLessonStatus(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: LessonStatusDto) {
    return this.lessons.setStatus(id, dto.status);
  }

  /* ---------------- Users & roles ---------------- */

  /** GET /api/admin/users?role=ADMIN&q=mike */
  @Get('users')
  listUsers(@Query() q: AdminListQuery) {
    return this.users.list({ q: q.q, role: q.role });
  }

  /** POST /api/admin/users — create a customer or staff admin account */
  @Post('users')
  createUser(@Body() dto: AdminCreateUserDto) {
    return this.users.create(dto);
  }

  /** PATCH /api/admin/users/:id/role  { role?, password? } */
  @Patch('users/:id/role')
  @HttpCode(200)
  updateUser(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: AdminUpdateUserDto, @CurrentUser() actor: User) {
    return this.users.update(id, dto, actor);
  }

  /* ---------------- Jobs ---------------- */

  /** POST /api/admin/reminders/run — trigger the reminder job now */
  @Post('reminders/run')
  @HttpCode(200)
  async runReminders() {
    return { sent: await this.reminders.sendReminders() };
  }
}
