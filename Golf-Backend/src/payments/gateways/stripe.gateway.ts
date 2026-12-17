import { PaymentMode } from '@prisma/client';
import Stripe from 'stripe';
import { CheckoutOrder, Outcome, PaymentGateway, TestResult } from './gateway.types';

export const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : (v?.id ?? null));

/** Stripe Checkout. `ref` is the checkout session id (cs_…). */
export class StripeGateway implements PaymentGateway {
  readonly provider = 'stripe' as const;
  private readonly stripe: Stripe;

  constructor(
    private readonly c: { secretKey: string; webhookSecret: string | null },
    readonly mode: PaymentMode,
  ) {
    this.stripe = new Stripe(c.secretKey, { timeout: 15_000, maxNetworkRetries: 1, telemetry: false, appInfo: { name: 'Salem Golf Zone' } });
  }

  async test(): Promise<TestResult> {
    try {
      const balance = await this.stripe.balance.retrieve();
      if (balance.livemode !== (this.mode === 'live')) {
        return { ok: false, message: `Stripe says this key belongs to ${balance.livemode ? 'live' : 'test'} mode, but ${this.mode} mode is selected.` };
      }
      return { ok: true, message: `Connected to Stripe in ${this.mode} mode.` };
    } catch (err) {
      if (err instanceof Stripe.errors.StripeAuthenticationError) return { ok: false, message: 'Stripe rejected this secret key. Check that it was copied in full and has not been rolled or deleted.' };
      if (err instanceof Stripe.errors.StripePermissionError) return { ok: false, message: 'This key does not have enough permissions. Use your standard secret key (sk_…).' };
      if (err instanceof Stripe.errors.StripeRateLimitError) return { ok: false, message: 'Stripe is receiving too many requests. Wait a minute and try again.' };
      return { ok: false, message: 'Stripe could not be reached. Check the server’s internet connection and try again.' };
    }
  }

  async create(o: CheckoutOrder) {
    const metadata = { bookingId: o.bookingId, bookingCode: o.bookingCode };
    const session = await this.stripe.checkout.sessions.create(
      {
        mode: 'payment',
        allowed_payment_method_types: ['card'], // confirmed instantly, so the slot never waits on a bank
        adaptive_pricing: { enabled: false }, // always charge exactly the booking's amount and currency
        client_reference_id: o.bookingId,
        metadata,
        payment_intent_data: { metadata, description: `${o.bookingCode} · ${o.title}` },
        ...(o.email ? { customer_email: o.email } : {}),
        line_items: [{ quantity: 1, price_data: { currency: o.currency, unit_amount: o.amount, product_data: { name: o.title, description: `${o.description} · ${o.bookingCode}` } } }],
        expires_at: Math.floor(o.expiresAt.getTime() / 1000),
        success_url: o.successUrl,
        cancel_url: o.cancelUrl,
      },
      { idempotencyKey: `booking-${o.bookingId}` },
    );
    if (!session.url) throw new Error('no checkout url');
    return { ref: session.id, url: session.url };
  }

  private outcome(s: Stripe.Checkout.Session): Outcome {
    if (s.payment_status === 'paid') return { state: 'paid', amount: s.amount_total ?? 0, currency: s.currency ?? '', paymentId: idOf(s.payment_intent) };
    return { state: s.status === 'open' ? 'open' : 'closed' };
  }

  async check(ref: string) {
    return this.outcome(await this.stripe.checkout.sessions.retrieve(ref));
  }

  async close(ref: string) {
    try {
      return this.outcome(await this.stripe.checkout.sessions.expire(ref));
    } catch {
      const now = await this.check(ref); // paid or expired a moment ago
      if (now.state === 'open') throw new Error('checkout could not be closed');
      return now;
    }
  }

  capture(ref: string) {
    return this.check(ref); // Stripe captures by itself
  }

  /** Throws StripeSignatureVerificationError when the signature doesn't match the raw body. */
  verifyWebhook(rawBody: Buffer, signature: string): Stripe.Event | null {
    return this.c.webhookSecret ? this.stripe.webhooks.constructEvent(rawBody, signature, this.c.webhookSecret) : null;
  }
}
