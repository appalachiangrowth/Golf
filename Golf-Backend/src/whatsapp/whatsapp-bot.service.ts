import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Room } from '@prisma/client';
import { SettingsService } from '../content/settings.service';
import { fullName, maskPhone, splitName } from '../common/phone.util';
import { addDays, diffDays, formatDateLong, formatDateShort, formatHour, formatTimeRange, isDateKey } from '../common/time.util';
import { AppConfigService } from '../config/app-config.service';
import { BookingsService } from '../bookings/bookings.service';
import { PricingService } from '../pricing/pricing.service';
import { RoomsService } from '../rooms/rooms.service';
import { UsersService } from '../users/users.service';
import * as msg from './messages';
import { BotPayload, SessionService } from './session.service';
import { ListRow, WhatsappService } from './whatsapp.service';

/** Normalised inbound message. */
export type BotInput =
  | { kind: 'text'; text: string }
  | { kind: 'reply'; id: string; title?: string }
  | { kind: 'other'; type: string };

const GREETINGS = new Set(['hi', 'hii', 'hey', 'hello', 'hola', 'menu', 'start', 'book', 'booking', 'help', 'main menu', 'salam', 'assalamualaikum']);
const MY_BOOKINGS = new Set(['my bookings', 'bookings', 'my booking', 'status']);
const MEMBERSHIP = new Set(['membership', 'member', 'membership info', 'vip']);
const CONTACT = new Set(['contact', 'contact us', 'location', 'address', 'directions', 'where', 'where are you', 'phone', 'call', 'email', 'hours', 'opening hours', 'timings', 'open']);
const STOP = new Set(['cancel', 'stop', 'reset', 'restart', 'quit', 'exit']);

const DAYS_SHOWN = 7;
const TIMES_PER_PAGE = 9;
const hrs = (n: number) => `${n} hr${n === 1 ? '' : 's'}`;

/**
 * Guided WhatsApp booking assistant:
 * Menu → Room → Date → Time → Duration → Clubs → Name → Summary → Confirm,
 * plus "My Bookings" (with cancellation) and "Membership Info".
 */
@Injectable()
export class WhatsappBotService {
  private readonly logger = new Logger(WhatsappBotService.name);

  constructor(
    private readonly wa: WhatsappService,
    private readonly sessions: SessionService,
    private readonly bookings: BookingsService,
    private readonly rooms: RoomsService,
    private readonly users: UsersService,
    private readonly pricing: PricingService,
    private readonly config: AppConfigService,
    private readonly settings: SettingsService,
  ) {}

  private get s() {
    return this.settings.all();
  }

  async handle(phone: string, profileName: string | undefined, input: BotInput): Promise<void> {
    try {
      await this.route(phone, profileName, input);
    } catch (err) {
      this.logger.error(`Bot error for ${maskPhone(phone)}: ${(err as Error).stack ?? err}`);
      await this.sessions.reset(phone).catch(() => undefined);
      await this.wa.sendButtons(phone, 'Sorry — something went wrong on our side. Please try again.', [
        { id: 'menu:book', title: 'Book a Room' },
        { id: 'menu:main', title: 'Main Menu' },
      ]);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                             */
  /* ------------------------------------------------------------------ */

  private async route(phone: string, profileName: string | undefined, input: BotInput) {
    const session = await this.sessions.get(phone);
    const payload: BotPayload = { ...session.payload, profileName: profileName || session.payload.profileName };

    if (input.kind === 'other') {
      await this.wa.sendText(phone, `Thanks! I can only read text and button replies here.`);
      return this.mainMenu(phone, payload);
    }

    if (input.kind === 'reply') {
      const [action, value = ''] = splitOnce(input.id, ':');
      switch (action) {
        case 'menu':
          if (value === 'book') return this.startBooking(phone, payload);
          if (value === 'bookings') return this.myBookings(phone);
          if (value === 'membership') return this.membershipInfo(phone);
          return this.mainMenu(phone, payload);
        case 'room':
          return this.onRoom(phone, payload, value);
        case 'date':
          return this.onDate(phone, payload, value);
        case 'times':
          return this.sendTimes(phone, payload, Number(value) || 0);
        case 'time':
          return this.onTime(phone, payload, Number(value));
        case 'dur':
          return this.onDuration(phone, payload, Number(value));
        case 'clubs':
          return this.onClubs(phone, payload, value === 'rent');
        case 'name':
          return payload.profileName ? this.onName(phone, payload, payload.profileName) : this.askName(phone, payload);
        case 'confirm':
          if (value === 'yes') return session.step === 'CONFIRM_BOOKING' ? this.onConfirm(phone, payload) : this.expired(phone, payload);
          await this.sessions.reset(phone);
          await this.wa.sendButtons(phone, 'No problem — nothing was booked.', [
            { id: 'menu:book', title: 'Start Over' },
            { id: 'menu:main', title: 'Main Menu' },
          ]);
          return;
        case 'cancel':
          return this.onCancelSelect(phone, value);
        case 'cancelok':
          return session.step === 'CONFIRM_CANCEL' && session.payload.cancelCode === value
            ? this.onCancelConfirm(phone, value)
            : this.expired(phone, payload);
        case 'cancelkeep':
          await this.sessions.reset(phone);
          await this.wa.sendButtons(phone, 'Great — your booking is unchanged. See you on the tee!', [
            { id: 'menu:bookings', title: 'My Bookings' },
            { id: 'menu:main', title: 'Main Menu' },
          ]);
          return;
        default:
          return this.mainMenu(phone, payload);
      }
    }

    // free text
    const text = input.text.trim();
    const t = text.toLowerCase().replace(/[!.?]+$/g, '').trim();
    if (STOP.has(t)) {
      await this.sessions.reset(phone);
      await this.wa.sendButtons(phone, 'Okay, I’ve cleared that. What would you like to do?', this.menuButtons());
      return;
    }
    if (session.step === 'ASK_NAME' && !GREETINGS.has(t)) return this.onName(phone, payload, text);
    if (MY_BOOKINGS.has(t)) return this.myBookings(phone);
    if (MEMBERSHIP.has(t)) return this.membershipInfo(phone);
    if (CONTACT.has(t)) return this.contactInfo(phone);
    if (/^(sgz|ls)-\d+$/i.test(t)) return this.onCancelSelect(phone, t.toUpperCase());
    if (GREETINGS.has(t) || session.step === 'IDLE') return this.mainMenu(phone, payload);

    await this.wa.sendButtons(phone, 'Please choose one of the options above, or start again below.', [
      { id: 'menu:book', title: 'Start Over' },
      { id: 'menu:main', title: 'Main Menu' },
    ]);
  }

  private menuButtons() {
    return [
      { id: 'menu:book', title: 'Book a Room' },
      { id: 'menu:bookings', title: 'My Bookings' },
      { id: 'menu:membership', title: 'Membership Info' },
    ];
  }

  private async mainMenu(phone: string, payload: BotPayload) {
    await this.sessions.save(phone, 'IDLE', { profileName: payload.profileName });
    const user = await this.users.findByPhone(phone);
    const first = user && user.firstName !== 'Guest' ? user.firstName : payload.profileName ? splitName(payload.profileName).firstName : '';
    await this.wa.sendButtons(
      phone,
      `Welcome to *${this.s.brand.name}*${first ? `, ${first}` : ''}.\n\nBook a simulator room in under a minute, check your bookings, or learn about our membership.\n\nReply *Contact* for our address, phone and opening hours.`,
      this.menuButtons(),
      { footer: 'Play, Improve, Conquer!' },
    );
  }

  private async expired(phone: string, payload: BotPayload) {
    await this.wa.sendText(phone, 'That option has expired. Let’s start again.');
    return this.mainMenu(phone, payload);
  }

  /* ------------------------------------------------------------------ */
  /* Booking flow                                                        */
  /* ------------------------------------------------------------------ */

  private async startBooking(phone: string, payload: BotPayload) {
    const rooms = await this.rooms.listActive();
    await this.sessions.save(phone, 'SELECT_ROOM', { profileName: payload.profileName });
    await this.wa.sendList(
      phone,
      'Choose your simulator room.',
      'Choose Room',
      [
        {
          title: 'Simulator Rooms',
          rows: rooms.map((r) => ({
            id: `room:${r.slug}`,
            title: `${r.name.replace('Simulator ', '')} — $${r.hourlyRate}/hr`,
            description: (r.description || r.features.filter((f) => f.length < 30).join(' · ')).slice(0, 72),
          })),
        },
      ],
      { header: 'Book a Room' },
    );
  }

  private async getRoom(slug?: string): Promise<Room | null> {
    if (!slug) return null;
    try {
      return await this.rooms.resolve(slug);
    } catch {
      return null;
    }
  }

  private async onRoom(phone: string, payload: BotPayload, slug: string) {
    const room = await this.getRoom(slug);
    if (!room) return this.startBooking(phone, payload);
    const next: BotPayload = { profileName: payload.profileName, roomSlug: room.slug };
    await this.sessions.save(phone, 'SELECT_DATE', next);
    return this.sendDates(phone, room);
  }

  private async sendDates(phone: string, room: Room) {
    const today = this.bookings.today();
    const rows: ListRow[] = [];
    for (let i = 0; i < DAYS_SHOWN; i++) {
      const date = addDays(today, i);
      const open = await this.bookings.availableStartHours(room, date);
      if (!open.length) continue;
      const title = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatDateShort(date);
      rows.push({
        id: `date:${date}`,
        title,
        description: `${i < 2 ? `${formatDateShort(date)} · ` : ''}${open.length} start time${open.length === 1 ? '' : 's'} open`,
      });
    }
    if (!rows.length) {
      await this.wa.sendButtons(phone, `${room.name} is fully booked for the next 7 days. Please try another room.`, [
        { id: 'menu:book', title: 'Choose Another' },
        { id: 'menu:main', title: 'Main Menu' },
      ]);
      return;
    }
    await this.wa.sendList(
      phone,
      `*${room.name}* · $${room.hourlyRate}/hr\n\nWhich day would you like to play?`,
      'Choose Date',
      [{ title: 'Next 7 days', rows }],
    );
  }

  private async onDate(phone: string, payload: BotPayload, date: string) {
    const room = await this.getRoom(payload.roomSlug);
    if (!room) return this.startBooking(phone, payload);
    const ahead = isDateKey(date) ? diffDays(this.bookings.today(), date) : -1;
    if (ahead < 0 || ahead >= DAYS_SHOWN) return this.sendDates(phone, room);
    const next: BotPayload = { profileName: payload.profileName, roomSlug: room.slug, date, timesPage: 0 };
    await this.sessions.save(phone, 'SELECT_TIME', next);
    return this.sendTimes(phone, next, 0);
  }

  private async sendTimes(phone: string, payload: BotPayload, page: number) {
    const room = await this.getRoom(payload.roomSlug);
    if (!room || !payload.date) return this.startBooking(phone, payload);
    const hours = await this.bookings.availableStartHours(room, payload.date);
    if (!hours.length) {
      await this.wa.sendText(phone, `Sorry — ${formatDateShort(payload.date)} is now fully booked in ${room.name}.`);
      await this.sessions.save(phone, 'SELECT_DATE', { profileName: payload.profileName, roomSlug: room.slug });
      return this.sendDates(phone, room);
    }

    const fitsOnePage = hours.length <= 10;
    const pages = fitsOnePage ? 1 : Math.ceil(hours.length / TIMES_PER_PAGE);
    const p = Math.min(Math.max(0, page), pages - 1);
    const slice = fitsOnePage ? hours : hours.slice(p * TIMES_PER_PAGE, (p + 1) * TIMES_PER_PAGE);
    const booked = await this.bookings.bookedHours(room.id, payload.date);

    const rows: ListRow[] = slice.map((h) => {
      const maxDur = [3, 2, 1].find((d) => this.bookings.slotStatus(payload.date!, h, d, booked) === 'available') ?? 1;
      const band = this.pricing.rateBand(h);
      return {
        id: `time:${h}`,
        title: formatHour(h),
        description: `${this.pricing.bandLabel(h)} · up to ${hrs(maxDur)} · members −$${this.pricing.memberDiscount(band)}/hr`,
      };
    });
    if (!fitsOnePage && p < pages - 1) rows.push({ id: `times:${p + 1}`, title: 'Later times →', description: 'See more start times' });
    else if (!fitsOnePage && p > 0 && rows.length < 10) rows.push({ id: `times:${p - 1}`, title: '← Earlier times', description: 'See earlier start times' });

    await this.sessions.save(phone, 'SELECT_TIME', { ...payload, timesPage: p });
    await this.wa.sendList(
      phone,
      `*${room.name}* · ${formatDateLong(payload.date)}\n\nPick a start time. Only open times are shown.`,
      'Choose Time',
      [{ title: 'Available start times', rows }],
    );
  }

  private async onTime(phone: string, payload: BotPayload, hour: number) {
    const room = await this.getRoom(payload.roomSlug);
    if (!room || !payload.date || !Number.isInteger(hour)) return this.startBooking(phone, payload);
    const durations = await this.bookings.availableDurations(room, payload.date, hour);
    if (!durations.length) {
      await this.wa.sendText(phone, `Sorry — ${formatHour(hour)} was just taken. Here are the times still open:`);
      return this.sendTimes(phone, payload, 0);
    }
    const next: BotPayload = { ...payload, startHour: hour, durationHours: undefined };
    await this.sessions.save(phone, 'SELECT_DURATION', next);
    await this.wa.sendButtons(
      phone,
      `*${room.name}*\n${formatDateLong(payload.date)} at ${formatHour(hour)}\n\nHow long would you like to play? ($${room.hourlyRate} per hour${room.peakRate && room.peakRate !== room.hourlyRate ? `, $${room.peakRate} at peak` : ''})`,
      durations.slice(0, 3).map((d) => ({ id: `dur:${d}`, title: d === 1 ? '1 Hour' : `${d} Hours` })),
    );
    if (durations.length > 3) {
      await this.wa.sendList(phone, 'Longer sessions are available too:', 'More lengths', [
        { title: 'Session length', rows: durations.slice(3).map((d) => ({ id: `dur:${d}`, title: `${d} Hours` })) },
      ]);
    }
  }

  private async onDuration(phone: string, payload: BotPayload, duration: number) {
    const room = await this.getRoom(payload.roomSlug);
    if (!room || !payload.date || payload.startHour === undefined) return this.startBooking(phone, payload);
    const durations = await this.bookings.availableDurations(room, payload.date, payload.startHour);
    if (!durations.includes(duration)) {
      await this.wa.sendText(phone, 'That length is no longer available from this start time.');
      return this.onTime(phone, payload, payload.startHour);
    }
    await this.sessions.save(phone, 'SELECT_CLUBS', { ...payload, durationHours: duration });
    const fee = this.settings.clubRentalFee;
    await this.wa.sendButtons(phone, `${this.settings.clubRentalText()}.`, [
      { id: 'clubs:own', title: 'Bring Own ($0)' },
      { id: 'clubs:rent', title: `Rent Clubs (+$${fee})` },
    ]);
  }

  private async onClubs(phone: string, payload: BotPayload, rent: boolean) {
    if (!payload.roomSlug || !payload.date || payload.startHour === undefined || !payload.durationHours) {
      return this.startBooking(phone, payload);
    }
    const next: BotPayload = { ...payload, clubRental: rent };
    const user = await this.users.findByPhone(phone);
    if (user && user.firstName && user.firstName !== 'Guest') {
      next.firstName = user.firstName;
      next.lastName = user.lastName;
      return this.sendSummary(phone, next);
    }
    return this.askName(phone, next);
  }

  private async askName(phone: string, payload: BotPayload) {
    await this.sessions.save(phone, 'ASK_NAME', payload);
    if (payload.profileName) {
      await this.wa.sendButtons(phone, 'What’s the full name for this booking?\n\nType it below, or tap to use your WhatsApp name.', [
        { id: 'name:profile', title: `Use ${splitName(payload.profileName).firstName}`.slice(0, 20) },
      ]);
    } else {
      await this.wa.sendText(phone, 'What’s the full name for this booking? (e.g. Mike Scott)');
    }
  }

  private async onName(phone: string, payload: BotPayload, raw: string) {
    const name = raw.replace(/\s+/g, ' ').trim();
    if (name.length < 2 || name.length > 60 || !/\p{L}/u.test(name)) {
      await this.wa.sendText(phone, 'Please reply with your full name (e.g. Mike Scott).');
      return;
    }
    if (!payload.roomSlug || payload.durationHours === undefined) return this.startBooking(phone, payload);
    const { firstName, lastName } = splitName(name);
    return this.sendSummary(phone, { ...payload, firstName, lastName });
  }

  private async sendSummary(phone: string, payload: BotPayload) {
    const quote = await this.bookings.quote({
      roomRef: payload.roomSlug!,
      startHour: payload.startHour!,
      durationHours: payload.durationHours!,
      clubRental: !!payload.clubRental,
      phone,
    });
    await this.sessions.save(phone, 'CONFIRM_BOOKING', payload);
    const lines = [
      '*Booking Summary*',
      '',
      `*Room:* ${quote.room.name}`,
      `*Date:* ${formatDateLong(payload.date!)}`,
      `*Time:* ${formatTimeRange(payload.startHour!, payload.durationHours!)} (${hrs(payload.durationHours!)})`,
      `*Name:* ${`${payload.firstName ?? ''} ${payload.lastName ?? ''}`.trim()}`,
      '',
      quote.peakRate !== quote.hourlyRate && quote.peakHours > 0
        ? `Room: ${hrs(quote.durationHours)} (${quote.peakHours} at peak) = ${msg.usd(quote.roomSubtotal)}`
        : `Room: ${msg.usd(quote.hourlyRate)} × ${hrs(quote.durationHours)} = ${msg.usd(quote.roomSubtotal)}`,
      payload.clubRental ? `Club rental: +${msg.usd(quote.clubRental)}` : 'Clubs: bringing my own',
    ];
    if (quote.discountAmount > 0) lines.push(`Member discount: −${msg.usd(quote.discountAmount)} ✨`);
    lines.push(`*Total: ${msg.usd(quote.totalAmount)}*`, '', `_${this.settings.cancellationPolicy}_`);
    await this.wa.sendButtons(phone, lines.join('\n'), [
      { id: 'confirm:yes', title: 'Confirm Booking' },
      { id: 'confirm:no', title: 'Cancel' },
    ]);
  }

  private async onConfirm(phone: string, payload: BotPayload) {
    if (!payload.roomSlug || !payload.date || payload.startHour === undefined || !payload.durationHours) {
      return this.expired(phone, payload);
    }
    try {
      const { booking } = await this.bookings.create({
        roomRef: payload.roomSlug,
        date: payload.date,
        startHour: payload.startHour,
        durationHours: payload.durationHours,
        clubRental: !!payload.clubRental,
        phone,
        firstName: payload.firstName,
        lastName: payload.lastName,
        source: 'WHATSAPP',
        notify: false,
      });
      await this.sessions.save(phone, 'IDLE', { profileName: payload.profileName });
      await this.wa.sendText(phone, msg.bookingTicket(this.s, booking));
    } catch (err) {
      if (err instanceof ConflictException) {
        await this.wa.sendText(phone, 'Sorry — that slot was just booked by someone else. Here are the times still open:');
        return this.sendTimes(phone, { ...payload, startHour: undefined, durationHours: undefined }, 0);
      }
      if (err instanceof HttpException) {
        await this.sessions.reset(phone);
        await this.wa.sendButtons(phone, errorMessage(err), [
          { id: 'menu:book', title: 'Start Over' },
          { id: 'menu:main', title: 'Main Menu' },
        ]);
        return;
      }
      throw err;
    }
  }

  /* ------------------------------------------------------------------ */
  /* My bookings & cancellation                                          */
  /* ------------------------------------------------------------------ */

  private async myBookings(phone: string) {
    const user = await this.users.findByPhone(phone);
    const upcoming = user ? await this.bookings.upcomingForUser(user.id) : [];
    if (!upcoming.length) {
      await this.sessions.reset(phone);
      await this.wa.sendButtons(phone, 'You have no upcoming bookings with this number.', [
        { id: 'menu:book', title: 'Book a Room' },
        { id: 'menu:main', title: 'Main Menu' },
      ]);
      return;
    }
    await this.sessions.save(phone, 'MY_BOOKINGS', {});
    const shown = upcoming.slice(0, 10);
    const body = [
      `*Your upcoming bookings* (${upcoming.length})`,
      '',
      ...shown
        .slice(0, 8)
        .map((b) => `*${b.bookingCode}* · ${b.room.name}\n${formatDateShort(b.bookingDate)} · ${formatTimeRange(b.startHour, b.durationHours)} · ${msg.usd(b.totalAmount)}`),
      '',
      'To cancel, tap *Cancel Booking* and choose one.',
    ].join('\n');
    await this.wa.sendList(phone, body, 'Cancel Booking', [
      {
        title: 'Choose a booking',
        rows: shown.map((b) => ({
          id: `cancel:${b.bookingCode}`,
          title: `${b.bookingCode} · ${b.room.name.replace('Simulator ', '')}`,
          description: `${formatDateShort(b.bookingDate)} · ${formatTimeRange(b.startHour, b.durationHours)}`,
        })),
      },
    ]);
  }

  private async onCancelSelect(phone: string, code: string) {
    const booking = await this.bookings.findByCode(code);
    if (!booking || booking.user.phone !== phone || booking.status !== 'CONFIRMED' || this.bookings.hoursUntilStart(booking) <= 0) {
      await this.wa.sendButtons(phone, 'I couldn’t find an upcoming booking with that ID on this number.', [
        { id: 'menu:bookings', title: 'My Bookings' },
        { id: 'menu:main', title: 'Main Menu' },
      ]);
      return;
    }
    await this.sessions.save(phone, 'CONFIRM_CANCEL', { cancelCode: booking.bookingCode });
    const late = this.bookings.isLateCancellation(booking);
    const lines = [
      `Cancel *${booking.bookingCode}*?`,
      '',
      `${booking.room.name}`,
      `${formatDateLong(booking.bookingDate)} · ${formatTimeRange(booking.startHour, booking.durationHours)}`,
    ];
    if (late) lines.push('', `⚠️ This is less than 3 hours before your start time. ${this.settings.cancellationPolicy}`);
    await this.wa.sendButtons(phone, lines.join('\n'), [
      { id: `cancelok:${booking.bookingCode}`, title: 'Yes, Cancel' },
      { id: 'cancelkeep', title: 'Keep Booking' },
    ]);
  }

  private async onCancelConfirm(phone: string, code: string) {
    try {
      const booking = await this.bookings.cancel(code, { phone, notify: false });
      await this.sessions.reset(phone);
      await this.wa.sendText(phone, msg.cancellationReceipt(this.s, booking));
    } catch (err) {
      if (err instanceof NotFoundException || err instanceof ForbiddenException || err instanceof BadRequestException) {
        await this.sessions.reset(phone);
        await this.wa.sendText(phone, errorMessage(err));
        return;
      }
      throw err;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Membership                                                          */
  /* ------------------------------------------------------------------ */

  private async contactInfo(phone: string) {
    await this.sessions.reset(phone);
    await this.wa.sendButtons(phone, msg.contactInfo(this.s), [
      { id: 'menu:book', title: 'Book a Room' },
      { id: 'menu:main', title: 'Main Menu' },
    ]);
  }

  private async membershipInfo(phone: string) {
    const user = await this.users.findByPhone(phone);
    const active = user ? await this.users.getActiveMembership(user.id) : null;
    await this.sessions.reset(phone);
    const greeting = user && active ? `${fullName(user)}\n\n` : '';
    await this.wa.sendButtons(phone, greeting + msg.membershipInfo(this.s, active, this.config.frontendUrl), [
      { id: 'menu:book', title: 'Book a Room' },
      { id: 'menu:main', title: 'Main Menu' },
    ]);
  }
}

function splitOnce(value: string, sep: string): [string, string?] {
  const i = value.indexOf(sep);
  return i === -1 ? [value] : [value.slice(0, i), value.slice(i + 1)];
}

function errorMessage(err: HttpException): string {
  const res = err.getResponse();
  if (typeof res === 'string') return res;
  const m = (res as { message?: string | string[] }).message;
  return Array.isArray(m) ? m[0] : m ?? err.message;
}
