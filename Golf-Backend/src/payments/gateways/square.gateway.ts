import { PaymentMode } from '@prisma/client';
import { createHmac, timingSafeEqual } from 'crypto';
import { CheckoutOrder, GatewayError, Outcome, PaymentGateway, TestResult, bookingIdIn } from './gateway.types';
import { providerRequest } from './http';

const HOST: Record<PaymentMode, string> = { test: 'https://connect.squareupsandbox.com', live: 'https://connect.squareup.com' };
const API_VERSION = '2026-12-16';

interface Money {
  amount?: number;
  currency?: string;
}
interface SquareOrder {
  id: string;
  state?: string;
  reference_id?: string;
  total_money?: Money;
  tenders?: { id?: string; payment_id?: string }[];
}
interface SquarePayment {
  id: string;
  status?: string;
  order_id?: string;
  note?: string;
  amount_money?: Money;
}
export interface SquareEvent {
  type?: string;
  data?: { object?: { payment?: SquarePayment } };
}

/** base64(HMAC-SHA256(signature key, notification URL + raw body)), compared in constant time. */
export function squareSignatureValid(rawBody: Buffer, signature: string, signatureKey: string, notificationUrl: string): boolean {
  const expected = createHmac('sha256', signatureKey).update(notificationUrl, 'utf8').update(rawBody).digest();
  const given = Buffer.from(signature, 'base64');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Square Checkout (Payment Links API). `ref` is the payment link id; its order carries our booking id. */
export class SquareGateway implements PaymentGateway {
  readonly provider = 'square' as const;

  constructor(
    private readonly c: { accessToken: string; locationId: string; signatureKey: string | null },
    readonly mode: PaymentMode,
  ) {}

  private request<T>(path: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
    return providerRequest<T>(`${HOST[this.mode]}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.c.accessToken}`, 'Square-Version': API_VERSION, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }

  async test(currency: string): Promise<TestResult> {
    const other = this.mode === 'live' ? 'Sandbox' : 'Production';
    try {
      const { location } = await this.request<{ location?: { status?: string; currency?: string; capabilities?: string[] } }>(`/v2/locations/${encodeURIComponent(this.c.locationId)}`);
      if (location?.status !== 'ACTIVE') return { ok: false, message: 'This Square location is not active. Choose another Location ID.' };
      if (location.currency?.toLowerCase() !== currency) return { ok: false, message: `This Square location takes payments in ${location.currency}, but ${currency.toUpperCase()} is selected.` };
      if (this.mode === 'live' && !location.capabilities?.includes('CREDIT_CARD_PROCESSING')) return { ok: false, message: 'This Square location can’t take card payments yet. Finish activating it in your Square Dashboard.' };
      return { ok: true, message: `Connected to Square in ${this.mode} mode.` };
    } catch (err) {
      const status = err instanceof GatewayError ? err.status : 0;
      if (status === 401) return { ok: false, message: `Square rejected this access token for ${this.mode} mode. Check that it was copied in full and isn’t your ${other} token.` };
      if (status === 403) return { ok: false, message: 'This access token can’t use that location. Check the Location ID and the token’s permissions.' };
      if (status === 404 || status === 400) return { ok: false, message: 'Square does not know this Location ID. Copy it from the Locations page of your Square application.' };
      return { ok: false, message: 'Square could not be reached. Try again in a minute.' };
    }
  }

  async create(o: CheckoutOrder) {
    const { payment_link: link } = await this.request<{ payment_link?: { id?: string; url?: string } }>('/v2/online-checkout/payment-links', 'POST', {
      idempotency_key: `booking-${o.bookingId}`,
      order: {
        location_id: this.c.locationId,
        reference_id: o.bookingId,
        line_items: [{ name: o.title, quantity: '1', note: o.description, base_price_money: { amount: o.amount, currency: o.currency.toUpperCase() } }],
      },
      checkout_options: {
        redirect_url: o.successUrl,
        // anything that could change the amount is off
        allow_tipping: false,
        enable_coupon: false,
        enable_loyalty: false,
        ask_for_shipping_address: false,
        accepted_payment_methods: { apple_pay: true, google_pay: true, cash_app_pay: false, afterpay_clearpay: false },
      },
      ...(o.email ? { pre_populated_data: { buyer_email: o.email } } : {}),
      payment_note: `${o.bookingCode} · ${o.bookingId}`,
    });
    if (!link?.id || !link.url) throw new GatewayError(200, 'no_checkout_url');
    return { ref: link.id, url: link.url };
  }

  private async order(id: string) {
    return (await this.request<{ order: SquareOrder }>(`/v2/orders/${encodeURIComponent(id)}`)).order;
  }

  private async payment(id: string) {
    return (await this.request<{ payment: SquarePayment }>(`/v2/payments/${encodeURIComponent(id)}`)).payment;
  }

  /** null = the link no longer exists. A link is only deleted while unpaid, which cancels its order. */
  private async orderIdOf(ref: string): Promise<string | null> {
    try {
      const { payment_link: link } = await this.request<{ payment_link?: { order_id?: string } }>(`/v2/online-checkout/payment-links/${encodeURIComponent(ref)}`);
      if (!link?.order_id) throw new GatewayError(200, 'no_order');
      return link.order_id;
    } catch (err) {
      if (err instanceof GatewayError && err.status === 404) return null;
      throw err;
    }
  }

  /** Adds up the order's payments (a guest may split a gift card and a card). */
  private async orderOutcome(orderId: string): Promise<Outcome> {
    const order = await this.order(orderId);
    const payments = await Promise.all((order.tenders ?? []).map((t) => t.payment_id ?? t.id).filter((id): id is string => !!id).map((id) => this.payment(id)));
    const done = payments.filter((p) => p.status === 'COMPLETED');
    const amount = done.reduce((sum, p) => sum + (p.amount_money?.amount ?? 0), 0);
    if (done.length && amount >= (order.total_money?.amount ?? Infinity)) {
      return { state: 'paid', amount, currency: (done[0].amount_money?.currency ?? '').toLowerCase(), paymentId: done[0].id };
    }
    if (payments.some((p) => p.status === 'APPROVED' || p.status === 'PENDING')) return { state: 'processing' };
    return { state: order.state === 'CANCELED' ? 'closed' : 'open' };
  }

  async check(ref: string): Promise<Outcome> {
    const orderId = await this.orderIdOf(ref);
    return orderId ? this.orderOutcome(orderId) : { state: 'closed' };
  }

  async close(ref: string): Promise<Outcome> {
    const orderId = await this.orderIdOf(ref);
    if (!orderId) return { state: 'closed' };
    try {
      await this.request(`/v2/online-checkout/payment-links/${encodeURIComponent(ref)}`, 'DELETE');
    } catch (err) {
      const now = await this.orderOutcome(orderId); // paid a moment ago?
      if (now.state === 'open') throw err;
      return now;
    }
    const now = await this.orderOutcome(orderId);
    return now.state === 'open' ? { state: 'closed' } : now;
  }

  capture(ref: string) {
    return this.check(ref); // Square captures by itself
  }

  verifyWebhook(rawBody: Buffer, signature: string, notificationUrl: string): boolean {
    return !!this.c.signatureKey && squareSignatureValid(rawBody, signature, this.c.signatureKey, notificationUrl);
  }

  /**
   * The booking behind a verified payment event. The event is only a hint: the order and
   * payment are read again from Square.
   */
  async bookingFor(event: SquareEvent): Promise<{ bookingId: string; paid: Outcome | null } | null> {
    const hint = event.data?.object?.payment;
    if (!event.type?.startsWith('payment.') || hint?.status !== 'COMPLETED' || !hint.order_id) return null;
    const byOrder = bookingIdIn((await this.order(hint.order_id)).reference_id);
    if (byOrder) return { bookingId: byOrder, paid: null };
    // Square's sandbox can report another order than the link's; only the payment note survives there
    if (this.mode !== 'test') return null;
    const p = await this.payment(hint.id);
    const byNote = bookingIdIn(p.note);
    if (!byNote || p.status !== 'COMPLETED') return null;
    return { bookingId: byNote, paid: { state: 'paid', amount: p.amount_money?.amount ?? 0, currency: (p.amount_money?.currency ?? '').toLowerCase(), paymentId: p.id } };
  }
}
