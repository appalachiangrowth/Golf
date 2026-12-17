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
import { GatewayError, OnlineProvider, Outcome, PaidDetails, isOnline } from './gateways/gateway.types';
import { PayPalEvent } from './gateways/paypal.gateway';
import { SquareEvent } from './gateways/square.gateway';
import { idOf } from './gateways/stripe.gateway';
import { PaymentSettingsService } from './payment-settings.service';

/** Stripe's shortest checkout is 30 minutes; the slot is held slightly longer so a last-second payment still fits. */
const SESSION_MINUTES = 31;
const HOLD_MINUTES = 35;
/** The clean-up job closes checkouts this long before their hold ends, so a slot is never freed while it can still be paid for. */
const CLOSE_EARLY_MS = 5 * 60_000;
/** Give up settling an abandoned checkout after this long (e.g. its provider key was deleted). */
const GIVE_UP_MS = 24 * 60 * 60 * 1000;

const UNAVAILABLE = 'Online payment is unavailable right now, so nothing was booked or charged. Please try again in a few minutes or call us.';

const INCLUDE = { room: true, user: true } as const;

interface Payment extends PaidDetails {
  bookingId: string;
}

/**
 * Turns website bookings into paid bookings. The amount always comes from the
 * booking row priced by PricingService — nothing sent by the browser is used.
 * Stripe, Square and PayPal differ only in their gateway (./gateways); this flow is shared.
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
    this.settings.beforeKeyChange = (provider) => this.closeOpenCheckouts(provider);
  }

  /* ---------------- Booking + checkout ---------------- */

  /**
   * Creates a website booking. When an online provider is on it returns a checkout URL and the
   * booking only holds its slot; otherwise it is confirmed right away, as before.
   */
  async book(input: CreateBookingInput, origin?: string) {
    const active = await this.settings.activeRow();
    if (!active || !isOnline(active.provider)) {
      const result = await this.bookings.create({ ...input, ...(active ? { payment: { provider: active.provider, currency: active.currency } } : {}) });
      return { ...result, checkoutUrl: null };
    }

    // Fails here (before anything is booked) if the saved keys can't be used
    const gateway = await this.settings.gateway(active.provider).catch((err) => {
      this.logger.error(`Checkout unavailable (${this.describe(err)})`);
      return null;
    });
    if (!gateway) throw new ServiceUnavailableException(UNAVAILABLE);
    await this.releaseOwnHold(input);

    const result = await this.bookings.create({
      ...input,
      payment: { provider: active.provider, currency: active.currency, holdUntil: new Date(Date.now() + HOLD_MINUTES * 60_000) },
    });
    const { booking } = result;
    if (booking.status === 'CONFIRMED') return { ...result, checkoutUrl: null }; // nothing to pay

    const site = origin && this.config.corsOrigins.includes(origin.replace(/\/$/, '')) ? origin.replace(/\/$/, '') : this.config.frontendUrl;
    try {
      const page = await gateway.create({
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        title: `${booking.room.name} · ${formatDateLong(booking.bookingDate)}`,
        description: `${formatTimeRange(booking.startHour, booking.durationHours)}${booking.clubRental ? ' · club rental' : ''}`,
        amount: booking.totalAmount * 100,
        currency: active.currency,
        email: booking.user.email,
        successUrl: `${site}/?payment=success&ref=${booking.id}`,
        cancelUrl: `${site}/?payment=cancelled&ref=${booking.id}`,
        expiresAt: new Date(Date.now() + SESSION_MINUTES * 60_000),
      });
      await this.prisma.booking.update({ where: { id: booking.id }, data: { paymentRef: page.ref } });
      return { ...result, checkoutUrl: page.url };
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
      this.logger.error(`Payment received for an unknown booking (${p.paymentId}). Check it in your payment provider's dashboard.`);
      return;
    }
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${target.roomId}:${target.bookingDate}`}))`;
      const b = await tx.booking.findUniqueOrThrow({ where: { id: p.bookingId } });
      if (b.paymentStatus === 'PAID') return null; // duplicate delivery
      if (p.amount !== b.totalAmount * 100 || p.currency !== b.paymentCurrency) {
        this.logger.error(`Payment for ${b.bookingCode} does not match its price (${p.amount} ${p.currency}). Not confirmed — check it in your payment provider's dashboard.`);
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
          ...(p.paymentId ? { paymentIntentId: p.paymentId } : {}),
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
   * Brings a PENDING booking to its final state by asking the provider: paid → confirmed,
   * otherwise the checkout is closed and the slot released.
   *
   * `releaseOpen: false` leaves an unfinished checkout alone.
   * `capture: false` doesn't take the money for a PayPal order the guest approved but then gave up.
   */
  async settle(b: Booking, opts: { releaseOpen?: boolean; capture?: boolean } = {}): Promise<void> {
    if (b.status !== 'PENDING') return;
    if (!b.paymentRef || !isOnline(b.paymentProvider)) {
      if (opts.releaseOpen !== false) await this.release(b.id);
      return;
    }
    const gateway = await this.settings.gateway(b.paymentProvider);
    if (!gateway) throw new ServiceUnavailableException('Online payment is not set up.');

    let now: Outcome = await gateway.check(b.paymentRef);
    if (now.state === 'approved') {
      // Only take the money while the slot is certainly the guest's
      const claimed = opts.capture !== false && (await this.claim(b));
      now = claimed ? await gateway.capture(b.paymentRef, b.id) : { state: 'closed' };
    }
    if (now.state === 'open') {
      if (opts.releaseOpen === false) return;
      now = await gateway.close(b.paymentRef);
    }
    if (now.state === 'paid') return this.markPaid({ ...now, bookingId: b.id });
    if (now.state === 'processing' && Date.now() - b.createdAt.getTime() < GIVE_UP_MS) {
      // the provider is reviewing the payment: keep the slot and look again on the next runs
      await this.prisma.booking.updateMany({ where: { id: b.id, status: 'PENDING' }, data: { paymentExpiresAt: new Date(Date.now() + 15 * 60_000) } });
      return;
    }
    await this.release(b.id);
  }

  /** Makes sure a PENDING booking still owns its slot, and holds it while the payment is captured. */
  private claim(b: Booking): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${b.roomId}:${b.bookingDate}`}))`;
      const now = await tx.booking.findUnique({ where: { id: b.id } });
      if (now?.status !== 'PENDING') return false;
      if (!now.paymentExpiresAt || now.paymentExpiresAt <= new Date()) {
        const taken = await this.bookings.bookedHours(b.roomId, b.bookingDate, tx);
        for (let h = b.startHour; h < b.startHour + b.durationHours; h++) if (taken.has(h)) return false;
      }
      const until = Math.max(now.paymentExpiresAt?.getTime() ?? 0, Date.now() + 10 * 60_000);
      await tx.booking.update({ where: { id: b.id }, data: { paymentExpiresAt: new Date(until) } });
      return true;
    });
  }

  /** A verified webhook says something happened to this booking: read its real state and apply it. */
  private async sync(provider: OnlineProvider, bookingId: string) {
    const b = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!b || b.paymentProvider !== provider || !b.paymentRef || b.paymentStatus === 'PAID') return;
    if (b.status === 'PENDING') return this.settle(b, { releaseOpen: false });
    // already released: if the guest paid after all, markPaid gives the slot back or flags a refund
    const gateway = await this.settings.gateway(provider);
    const now = await gateway?.check(b.paymentRef);
    if (now?.state === 'paid') await this.markPaid({ ...now, bookingId });
  }

  private release(id: string) {
    return this.prisma.booking.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: 'CANCELLED', paymentStatus: 'UNPAID', cancelledAt: new Date(), paymentExpiresAt: null },
    });
  }

  /** Before a provider account is replaced: the new keys can't see checkouts opened with the old ones. */
  private async closeOpenCheckouts(provider: OnlineProvider) {
    const open = await this.prisma.booking.findMany({ where: { status: 'PENDING', paymentProvider: provider } });
    for (const b of open) await this.settle(b).catch((err) => this.logger.warn(`Could not close checkout for ${b.bookingCode} (${this.describe(err)})`));
  }

  /** Every 5 minutes: settle checkouts whose hold is ending (also catches payments whose webhook never arrived). */
  @Cron('*/5 * * * *', { name: 'payment-holds' })
  async sweep() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const expired = await this.prisma.booking.findMany({ where: { status: 'PENDING', paymentExpiresAt: { lt: new Date(Date.now() + CLOSE_EARLY_MS) } }, take: 100 });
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

  /* ---------------- Webhooks (signature already verified) ---------------- */

  async handleSquare(event: SquareEvent) {
    const gateway = await this.settings.gateway('square');
    const found = await gateway?.bookingFor(event);
    if (!found) return;
    if (found.paid?.state !== 'paid') return this.sync('square', found.bookingId);
    const b = await this.prisma.booking.findUnique({ where: { id: found.bookingId }, select: { paymentProvider: true } });
    if (b?.paymentProvider === 'square') await this.markPaid({ ...found.paid, bookingId: found.bookingId });
  }

  async handlePayPal(event: PayPalEvent) {
    const gateway = await this.settings.gateway('paypal');
    const bookingId = gateway?.bookingFor(event);
    if (bookingId) await this.sync('paypal', bookingId);
  }

  async handleStripe(event: Stripe.Event, mode: 'test' | 'live') {
    if (event.livemode !== (mode === 'live')) return;
    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object;
        const bookingId = s.metadata?.bookingId;
        if (bookingId && s.payment_status === 'paid') await this.markPaid({ bookingId, amount: s.amount_total ?? 0, currency: s.currency ?? '', paymentId: idOf(s.payment_intent) });
        break;
      }
      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        if (pi.metadata?.bookingId) {
          await this.markPaid({ bookingId: pi.metadata.bookingId, amount: pi.amount_received, currency: pi.currency, paymentId: pi.id });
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
    if (!b || !isOnline(b.paymentProvider)) throw new NotFoundException('Booking not found');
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

  /** Confirms with the provider directly (and captures an approved PayPal order), so the guest sees their booking even if the webhook is slow or misconfigured. */
  async status(ref: string) {
    const b = await this.byRef(ref);
    if (b.status === 'PENDING') {
      await this.settle(b, { releaseOpen: false }).catch((err) => this.logger.warn(`Status check for ${b.bookingCode} failed (${this.describe(err)})`));
      return this.receipt(await this.byRef(ref));
    }
    return this.receipt(b);
  }

  /** The guest left the payment page without paying: close it and free the slot. */
  async abandon(ref: string) {
    const b = await this.byRef(ref);
    await this.settle(b, { capture: false }).catch((err) => this.logger.warn(`Could not release ${b.bookingCode} (${this.describe(err)})`));
    return this.receipt(await this.byRef(ref));
  }

  /** Staff cancellation of a booking that is still being paid. */
  async settleByCode(code: string) {
    const b = await this.bookings.findByCode(code);
    if (b?.status === 'PENDING') await this.settle(b, { capture: false });
  }

  /** Error type only: provider messages can quote parts of a key or request. */
  private describe(err: unknown): string {
    if (err instanceof Stripe.errors.StripeError) return `${err.type}${err.code ? ` ${err.code}` : ''}`;
    if (err instanceof GatewayError) return err.message;
    if (err instanceof HttpException) return err.message;
    return (err as Error)?.name ?? 'error';
  }
}
