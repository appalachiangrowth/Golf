import { HttpException, Injectable, Logger, NotFoundException, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Booking } from '@prisma/client';
import Stripe from 'stripe';
import { BookingsService, CreateBookingInput } from '../bookings/bookings.service';
import { formatDateLong, formatTimeRange } from '../common/time.util';
import { BookingWithRelations } from '../common/types';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../whatsapp/notifications.service';
import { PaymentSettingsService } from './payment-settings.service';

/** Stripe's shortest checkout is 30 minutes; the slot is held slightly longer so a last-second payment still fits. */
const SESSION_MINUTES = 31;
const HOLD_MINUTES = 35;
/** Give up settling an abandoned checkout after this long (e.g. its Stripe key was deleted). */
const GIVE_UP_MS = 24 * 60 * 60 * 1000;

const UNAVAILABLE = 'Online payment is unavailable right now, so nothing was booked or charged. Please try again in a few minutes or call us.';

const INCLUDE = { room: true, user: true } as const;

interface Payment {
  bookingId: string;
  amount: number;
  currency: string;
  sessionId?: string;
  paymentIntentId?: string | null;
}

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : (v?.id ?? null));

/**
 * Turns website bookings into paid bookings. The amount always comes from the
 * booking row priced by PricingService — nothing sent by the browser is used.
 *
 * A booking is marked paid from three places (webhook, the guest's return page,
 * and the clean-up job); all go through markPaid(), which is idempotent.
 */
@Injectable()
export class CheckoutService implements OnModuleInit {
  private readonly logger = new Logger(CheckoutService.name);
  private sweeping = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
    private readonly settings: PaymentSettingsService,
    private readonly notifications: NotificationsService,
    private readonly config: AppConfigService,
  ) {}

  onModuleInit() {
    this.settings.beforeKeyChange = () => this.closeOpenCheckouts();
  }

  /* ---------------- Booking + checkout ---------------- */

  /**
   * Creates a website booking. When Stripe is on it returns a checkout URL and the
   * booking only holds its slot; otherwise it is confirmed right away, as before.
   */
  async book(input: CreateBookingInput, origin?: string) {
    const active = await this.settings.activeRow();
    if (active?.provider !== 'stripe') {
      const result = await this.bookings.create({ ...input, ...(active ? { payment: { provider: active.provider, currency: active.currency } } : {}) });
      return { ...result, checkoutUrl: null };
    }

    // Fails here (before anything is booked) if the saved keys can't be used
    const { stripe } = await this.settings.getActivePaymentClient().catch((err) => {
      this.logger.error(`Checkout unavailable (${this.describe(err)})`);
      throw new ServiceUnavailableException(UNAVAILABLE);
    });
    await this.releaseOwnHold(input);

    const result = await this.bookings.create({
      ...input,
      payment: { provider: 'stripe', currency: active.currency, holdUntil: new Date(Date.now() + HOLD_MINUTES * 60_000) },
    });
    const { booking } = result;
    if (booking.status === 'CONFIRMED') return { ...result, checkoutUrl: null }; // nothing to pay

    const site = origin && this.config.corsOrigins.includes(origin.replace(/\/$/, '')) ? origin.replace(/\/$/, '') : this.config.frontendUrl;
    try {
      const metadata = { bookingId: booking.id, bookingCode: booking.bookingCode };
      const session = await stripe.checkout.sessions.create(
        {
          mode: 'payment',
          allowed_payment_method_types: ['card'], // confirmed instantly, so the slot never waits on a bank
          adaptive_pricing: { enabled: false }, // always charge exactly the booking's amount and currency
          client_reference_id: booking.id,
          metadata,
          payment_intent_data: { metadata, description: `${booking.bookingCode} · ${booking.room.name}` },
          ...(booking.user.email ? { customer_email: booking.user.email } : {}),
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: active.currency,
                unit_amount: booking.totalAmount * 100,
                product_data: {
                  name: `${booking.room.name} · ${formatDateLong(booking.bookingDate)}`,
                  description: `${formatTimeRange(booking.startHour, booking.durationHours)}${booking.clubRental ? ' · club rental' : ''} · ${booking.bookingCode}`,
                },
              },
            },
          ],
          expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
          success_url: `${site}/?payment=success&ref=${booking.id}`,
          cancel_url: `${site}/?payment=cancelled&ref=${booking.id}`,
        },
        { idempotencyKey: `booking-${booking.id}` },
      );
      if (!session.url) throw new Error('no checkout url');
      await this.prisma.booking.update({ where: { id: booking.id }, data: { paymentRef: session.id } });
      return { ...result, checkoutUrl: session.url };
    } catch (err) {
      this.logger.error(`Checkout could not be created for ${booking.bookingCode} (${this.describe(err)})`);
      // free the slot; the guest was never given a payment page
      await this.prisma.booking.deleteMany({ where: { id: booking.id, status: 'PENDING', paymentRef: null } });
      throw new ServiceUnavailableException(UNAVAILABLE);
    }
  }

  /** A guest who left checkout and tries the same slot again shouldn't be blocked by their own hold. */
  private async releaseOwnHold(input: CreateBookingInput) {
    if (!input.phone) return;
    const end = input.startHour + input.durationHours;
    const held = await this.prisma.booking.findMany({ where: { status: 'PENDING', bookingDate: input.date, user: { phone: input.phone } } });
    for (const b of held) {
      if (b.startHour < end && input.startHour < b.startHour + b.durationHours) {
        await this.settle(b).catch((err) => this.logger.warn(`Could not release ${b.bookingCode} (${this.describe(err)})`));
      }
    }
  }

  /* ---------------- Settling ---------------- */

  /**
   * Marks a booking paid and confirms it, exactly once. Takes the same room/date lock
   * as new bookings. If the hold ran out and the slot was taken meanwhile, the booking
   * is left CANCELLED + PAID, which staff see as "Paid: check refund".
   */
  async markPaid(p: Payment): Promise<void> {
    const target = await this.prisma.booking.findUnique({ where: { id: p.bookingId }, select: { roomId: true, bookingDate: true } });
    if (!target) {
      this.logger.error(`Payment received for an unknown booking (${p.paymentIntentId ?? p.sessionId}). Check it in Stripe.`);
      return;
    }
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${target.roomId}:${target.bookingDate}`}))`;
      const b = await tx.booking.findUniqueOrThrow({ where: { id: p.bookingId } });
      if (b.paymentStatus === 'PAID') return null; // duplicate delivery
      if (p.amount !== b.totalAmount * 100 || p.currency !== b.paymentCurrency) {
        this.logger.error(`Payment for ${b.bookingCode} does not match its price (${p.amount} ${p.currency}). Not confirmed — check it in Stripe.`);
        return null;
      }
      let confirm = true;
      if (b.status === 'CANCELLED' || (b.status === 'PENDING' && (!b.paymentExpiresAt || b.paymentExpiresAt <= new Date()))) {
        const taken = await this.bookings.bookedHours(b.roomId, b.bookingDate, tx);
        for (let h = b.startHour; h < b.startHour + b.durationHours; h++) if (taken.has(h)) confirm = false;
      }
      return tx.booking.update({
        where: { id: b.id },
        data: {
          paymentStatus: 'PAID',
          amountPaid: p.amount,
          paidAt: new Date(),
          paymentExpiresAt: null,
          ...(p.sessionId ? { paymentRef: p.sessionId } : {}),
          ...(p.paymentIntentId ? { paymentIntentId: p.paymentIntentId } : {}),
          ...(confirm ? { status: 'CONFIRMED', cancelledAt: null } : { status: 'CANCELLED', cancelledAt: b.cancelledAt ?? new Date() }),
        },
        include: INCLUDE,
      });
    });
    if (!result) return;
    if (result.status === 'CONFIRMED') {
      this.logger.log(`Booking ${result.bookingCode} paid and confirmed`);
      this.notifications.background(this.notifications.bookingConfirmed(result), `confirmation ${result.bookingCode}`);
    } else {
      this.logger.error(`REFUND DUE: ${result.bookingCode} was paid after its slot had been released and taken.`);
    }
  }

  /**
   * Brings a PENDING booking to its final state by asking Stripe: paid → confirmed,
   * otherwise the checkout is closed and the slot released. With `releaseOpen: false`
   * an unfinished checkout is left alone.
   */
  async settle(b: Booking, opts: { releaseOpen?: boolean } = {}): Promise<void> {
    if (b.status !== 'PENDING') return;
    if (b.paymentRef) {
      const { stripe } = await this.settings.getActivePaymentClient();
      let session = await stripe.checkout.sessions.retrieve(b.paymentRef);
      if (session.status === 'open') {
        if (opts.releaseOpen === false) return;
        try {
          session = await stripe.checkout.sessions.expire(b.paymentRef);
        } catch {
          session = await stripe.checkout.sessions.retrieve(b.paymentRef); // paid or expired a moment ago
          if (session.status === 'open') throw new Error('checkout could not be closed');
        }
      }
      if (session.payment_status === 'paid') return this.markPaid(this.fromSession(session, b.id));
    } else if (opts.releaseOpen === false) return;
    await this.release(b.id);
  }

  private release(id: string) {
    return this.prisma.booking.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'CANCELLED', paymentStatus: 'UNPAID', cancelledAt: new Date(), paymentExpiresAt: null },
    });
  }

  private fromSession(s: Stripe.Checkout.Session, bookingId: string): Payment {
    return { bookingId, amount: s.amount_total ?? 0, currency: s.currency ?? '', sessionId: s.id, paymentIntentId: idOf(s.payment_intent) };
  }

  /** Before the Stripe key is replaced: the new key can't see checkouts opened with the old one. */
  private async closeOpenCheckouts() {
    const open = await this.prisma.booking.findMany({ where: { status: 'PENDING', paymentProvider: 'stripe' } });
    for (const b of open) await this.settle(b).catch((err) => this.logger.warn(`Could not close checkout for ${b.bookingCode} (${this.describe(err)})`));
  }

  /** Every 5 minutes: settle checkouts whose hold ran out (also catches payments whose webhook never arrived). */
  @Cron('*/5 * * * *', { name: 'payment-holds' })
  async sweep() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const expired = await this.prisma.booking.findMany({ where: { status: 'PENDING', paymentExpiresAt: { lt: new Date() } }, take: 100 });
      for (const b of expired) {
        try {
          await this.settle(b);
        } catch (err) {
          this.logger.warn(`Could not settle ${b.bookingCode} (${this.describe(err)})`);
          if (Date.now() - b.createdAt.getTime() > GIVE_UP_MS) await this.release(b.id);
        }
      }
    } catch (err) {
      this.logger.error(`Payment clean-up failed (${this.describe(err)})`);
    } finally {
      this.sweeping = false;
    }
  }

  /* ---------------- Webhook ---------------- */

  async handleEvent(event: Stripe.Event, mode: 'test' | 'live') {
    if (event.livemode !== (mode === 'live')) return;
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object;
        const bookingId = s.metadata?.bookingId;
        if (bookingId && s.payment_status === 'paid') await this.markPaid(this.fromSession(s, bookingId));
        break;
      }
      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        if (pi.metadata?.bookingId) {
          await this.markPaid({ bookingId: pi.metadata.bookingId, amount: pi.amount_received, currency: pi.currency, paymentIntentId: pi.id });
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        // the guest can retry on the same Stripe page, so the hold stays
        const code = event.data.object.metadata?.bookingCode;
        if (code) this.logger.log(`Card payment failed for ${code}; the guest can try again`);
        break;
      }
    }
  }

  /* ---------------- Guest return page ---------------- */

  private async byRef(ref: string): Promise<BookingWithRelations> {
    const b = await this.prisma.booking.findUnique({ where: { id: ref }, include: INCLUDE });
    if (!b || b.paymentProvider !== 'stripe') throw new NotFoundException('Booking not found');
    return b;
  }

  private receipt(b: BookingWithRelations) {
    return {
      state: b.status === 'PENDING' ? 'pending' : b.paymentStatus === 'PAID' ? (b.status === 'CONFIRMED' ? 'paid' : 'refund_due') : 'cancelled',
      bookingCode: b.bookingCode,
      roomName: b.room.name,
      bookingDate: b.bookingDate,
      startHour: b.startHour,
      durationHours: b.durationHours,
      totalAmount: b.totalAmount,
    };
  }

  /** Confirms with Stripe directly, so the guest sees their booking even if the webhook is slow or misconfigured. */
  async status(ref: string) {
    const b = await this.byRef(ref);
    if (b.status === 'PENDING') {
      await this.settle(b, { releaseOpen: false }).catch((err) => this.logger.warn(`Status check for ${b.bookingCode} failed (${this.describe(err)})`));
      return this.receipt(await this.byRef(ref));
    }
    return this.receipt(b);
  }

  /** The guest pressed "back" on the Stripe page: close it and free the slot. */
  async abandon(ref: string) {
    const b = await this.byRef(ref);
    await this.settle(b).catch((err) => this.logger.warn(`Could not release ${b.bookingCode} (${this.describe(err)})`));
    return this.receipt(await this.byRef(ref));
  }

  /** Staff cancellation of a booking that is still being paid. */
  async settleByCode(code: string) {
    const b = await this.bookings.findByCode(code);
    if (b?.status === 'PENDING') await this.settle(b);
  }

  /** Error type only: Stripe messages can quote parts of a key or request. */
  private describe(err: unknown): string {
    if (err instanceof Stripe.errors.StripeError) return `${err.type}${err.code ? ` ${err.code}` : ''}`;
    if (err instanceof HttpException) return err.message;
    return (err as Error)?.name ?? 'error';
  }
}
