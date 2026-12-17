import { PaymentMode } from '@prisma/client';
import { createHash } from 'crypto';
import { CheckoutOrder, GatewayError, Outcome, PaymentGateway, TestResult, bookingIdIn } from './gateway.types';
import { providerRequest } from './http';

const HOST: Record<PaymentMode, string> = { test: 'https://api-m.sandbox.paypal.com', live: 'https://api-m.paypal.com' };
export const PAYPAL_EVENTS = ['CHECKOUT.ORDER.APPROVED', 'PAYMENT.CAPTURE.COMPLETED', 'PAYMENT.CAPTURE.DENIED'];

interface Capture {
  id: string;
  status?: string;
  amount?: { value?: string; currency_code?: string };
}
interface PayPalOrder {
  id: string;
  status?: string;
  links?: { rel?: string; href?: string }[];
  purchase_units?: { payments?: { captures?: Capture[] } }[];
}
export interface PayPalEvent {
  event_type?: string;
  resource?: { custom_id?: string; purchase_units?: { custom_id?: string }[] };
}
export interface PayPalHeaders {
  authAlgo?: string;
  certUrl?: string;
  transmissionId?: string;
  transmissionSig?: string;
  transmissionTime?: string;
}

/** "35.00" → 3500; anything unexpected → -1, which never matches a price */
export const toCents = (v: string | undefined) => (v && /^\d{1,9}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : -1);
const toValue = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;

/** Short-lived access tokens, kept in memory. The key covers host and credentials, so new keys never reuse an old token. */
const tokens = new Map<string, { token: string; until: number }>();

/**
 * PayPal Orders v2. `ref` is the order id. Nothing is charged until we capture,
 * so a checkout we no longer want is closed simply by never capturing it.
 */
export class PayPalGateway implements PaymentGateway {
  readonly provider = 'paypal' as const;
  private readonly host: string;
  private readonly cacheKey: string;

  constructor(
    private readonly c: { clientId: string; clientSecret: string; webhookId: string | null },
    readonly mode: PaymentMode,
    private readonly webhookUrl: string,
  ) {
    this.host = HOST[mode];
    this.cacheKey = createHash('sha256').update(`${mode}\n${c.clientId}\n${c.clientSecret}`).digest('hex');
  }

  private async token(fresh = false): Promise<string> {
    const cached = tokens.get(this.cacheKey);
    if (!fresh && cached && cached.until > Date.now()) return cached.token;
    const res = await providerRequest<{ access_token?: string; expires_in?: number }>(`${this.host}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.c.clientId}:${this.c.clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!res?.access_token) throw new GatewayError(200, 'no_token');
    for (const [k, v] of tokens) if (v.until <= Date.now()) tokens.delete(k);
    tokens.set(this.cacheKey, { token: res.access_token, until: Date.now() + Math.max(0, (res.expires_in ?? 0) - 120) * 1000 });
    return res.access_token;
  }

  /** `body` is JSON text, so a webhook event can be passed on byte for byte. */
  private async request<T>(path: string, method: 'GET' | 'POST' = 'GET', body?: string, requestId?: string): Promise<T> {
    const send = (token: string) =>
      providerRequest<T>(`${this.host}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(requestId ? { 'PayPal-Request-Id': requestId, Prefer: 'return=representation' } : {}),
        },
        ...(body ? { body } : {}),
      });
    try {
      return await send(await this.token());
    } catch (err) {
      if (err instanceof GatewayError && err.status === 401) return send(await this.token(true)); // token revoked early
      throw err;
    }
  }

  async test(): Promise<TestResult> {
    const other = this.mode === 'live' ? 'Sandbox' : 'Live';
    try {
      await this.token(true);
    } catch (err) {
      if (err instanceof GatewayError && (err.status === 401 || err.status === 400)) {
        return { ok: false, message: `PayPal rejected the Client ID or Client Secret for ${this.mode} mode. Check that both were copied in full and aren’t your ${other} keys.` };
      }
      return { ok: false, message: 'PayPal could not be reached. Try again in a minute.' };
    }
    if (!this.c.webhookId) return { ok: true, message: `Connected to PayPal in ${this.mode} mode. Add the Webhook ID to finish.` };
    try {
      const hook = await this.request<{ url?: string; event_types?: { name?: string }[] }>(`/v1/notifications/webhooks/${encodeURIComponent(this.c.webhookId)}`);
      if (hook.url !== this.webhookUrl) return { ok: false, message: 'The keys work, but this webhook points to another address. Its URL in PayPal must be exactly the one shown on this page.' };
      const names = (hook.event_types ?? []).map((e) => e.name);
      const missing = names.includes('*') ? [] : PAYPAL_EVENTS.filter((e) => !names.includes(e));
      if (missing.length) return { ok: false, message: `The keys work, but the webhook is missing these events: ${missing.join(', ')}.` };
      return { ok: true, message: `Connected to PayPal in ${this.mode} mode, and the webhook is set up correctly.` };
    } catch (err) {
      if (err instanceof GatewayError && err.status >= 400 && err.status < 500) return { ok: false, message: `The keys work, but PayPal doesn’t know this Webhook ID in ${this.mode} mode. Copy it from the same PayPal app.` };
      return { ok: false, message: 'PayPal could not be reached. Try again in a minute.' };
    }
  }

  async create(o: CheckoutOrder) {
    const order = await this.request<PayPalOrder>(
      '/v2/checkout/orders',
      'POST',
      JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            custom_id: o.bookingId,
            invoice_id: `${o.bookingCode}-${o.bookingId.slice(0, 8)}`,
            description: `${o.bookingCode} · ${o.title} · ${o.description}`.slice(0, 127),
            amount: { currency_code: o.currency.toUpperCase(), value: toValue(o.amount) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: 'Salem Golf Zone',
              user_action: 'PAY_NOW',
              shipping_preference: 'NO_SHIPPING',
              payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
              return_url: o.successUrl,
              cancel_url: o.cancelUrl,
            },
          },
        },
      }),
      `create-${o.bookingId}`,
    );
    const url = order.links?.find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href;
    if (!order.id || !url) throw new GatewayError(200, 'no_checkout_url');
    return { ref: order.id, url };
  }

  private outcome(o: PayPalOrder): Outcome {
    if (o.status === 'APPROVED') return { state: 'approved' };
    if (o.status === 'COMPLETED') {
      const captures = (o.purchase_units ?? []).flatMap((u) => u.payments?.captures ?? []);
      const done = captures.find((c) => c.status === 'COMPLETED');
      if (done) return { state: 'paid', amount: toCents(done.amount?.value), currency: (done.amount?.currency_code ?? '').toLowerCase(), paymentId: done.id };
      return { state: captures.some((c) => c.status === 'PENDING') ? 'processing' : 'closed' };
    }
    return { state: o.status === 'VOIDED' ? 'closed' : 'open' };
  }

  async check(ref: string): Promise<Outcome> {
    try {
      return this.outcome(await this.request<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(ref)}`));
    } catch (err) {
      if (err instanceof GatewayError && err.status === 404) return { state: 'closed' }; // unapproved orders expire
      throw err;
    }
  }

  async close(ref: string): Promise<Outcome> {
    const now = await this.check(ref);
    return now.state === 'open' || now.state === 'approved' ? { state: 'closed' } : now;
  }

  /** Two requests at once (return page + webhook) share one PayPal-Request-Id, so the guest is charged once. */
  async capture(ref: string, bookingId: string): Promise<Outcome> {
    try {
      return this.outcome(await this.request<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(ref)}/capture`, 'POST', '{}', `capture-${bookingId}`));
    } catch (err) {
      if (!(err instanceof GatewayError) || err.status !== 422) throw err;
      if (err.code === 'ORDER_ALREADY_CAPTURED') return this.check(ref);
      if (err.code === 'ORDER_NOT_APPROVED') return { state: 'open' };
      // refused for good (card declined, account restricted…): nothing was charged
      if (/DECLINED|CANNOT_PAY|RESTRICTED|EXPIRED|LIMIT|PAYER_ACTION_REQUIRED|COMPLIANCE|TRANSACTION_REFUSED/.test(err.code)) return { state: 'closed' };
      throw err;
    }
  }

  /** Asks PayPal whether it really sent this event. The raw body is embedded unchanged, as the signature covers its exact bytes. */
  async verifyWebhook(rawBody: Buffer, h: PayPalHeaders): Promise<boolean> {
    if (!this.c.webhookId || !h.authAlgo || !h.certUrl || !h.transmissionId || !h.transmissionSig || !h.transmissionTime) return false;
    if (!/^https:\/\/([a-z0-9-]+\.)*paypal\.com\//i.test(h.certUrl)) return false;
    const raw = rawBody.toString('utf8');
    try {
      JSON.parse(raw);
    } catch {
      return false;
    }
    const fields = JSON.stringify({
      auth_algo: h.authAlgo,
      cert_url: h.certUrl,
      transmission_id: h.transmissionId,
      transmission_sig: h.transmissionSig,
      transmission_time: h.transmissionTime,
      webhook_id: this.c.webhookId,
    });
    try {
      const res = await this.request<{ verification_status?: string }>('/v1/notifications/verify-webhook-signature', 'POST', `${fields.slice(0, -1)},"webhook_event":${raw}}`);
      return res?.verification_status === 'SUCCESS';
    } catch (err) {
      if (err instanceof GatewayError && (err.status === 400 || err.status === 422)) return false; // malformed = forged
      throw err;
    }
  }

  bookingFor(event: PayPalEvent): string | null {
    if (!event.event_type || !PAYPAL_EVENTS.includes(event.event_type)) return null;
    return bookingIdIn(event.resource?.custom_id ?? event.resource?.purchase_units?.[0]?.custom_id);
  }
}
