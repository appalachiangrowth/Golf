import { PaymentMode } from '@prisma/client';

/** Providers that take the payment online, on their own hosted page. */
export type OnlineProvider = 'stripe' | 'square' | 'paypal';
export const isOnline = (p: string | null | undefined): p is OnlineProvider => p === 'stripe' || p === 'square' || p === 'paypal';

/** What a guest is about to pay for. Built from the booking row only. */
export interface CheckoutOrder {
  bookingId: string;
  bookingCode: string;
  title: string;
  description: string;
  /** Smallest currency unit (cents) */
  amount: number;
  /** Lowercase ISO code */
  currency: string;
  email: string | null;
  successUrl: string;
  cancelUrl: string;
  /** When the hosted page should stop working, where the provider supports it */
  expiresAt: Date;
}

export interface PaidDetails {
  amount: number;
  currency: string;
  /** Provider payment id, used to find or refund it */
  paymentId: string | null;
}

/**
 * Where a checkout stands, always read from the provider's API:
 * open       – not paid yet
 * approved   – PayPal only: the guest agreed, the money still has to be captured
 * processing – taken from the guest, the provider is still reviewing it
 * closed     – ended unpaid; it can't be paid any more
 */
export type Outcome = { state: 'open' | 'approved' | 'processing' | 'closed' } | ({ state: 'paid' } & PaidDetails);

export interface TestResult {
  ok: boolean;
  message: string;
}

/** One hosted-checkout provider, built on demand from the credentials saved right now. */
export interface PaymentGateway {
  readonly provider: OnlineProvider;
  readonly mode: PaymentMode;
  /** Read-only credential check in plain language; never exposes keys or raw errors */
  test(currency: string): Promise<TestResult>;
  /** Creates the hosted page. `ref` is stored on the booking */
  create(order: CheckoutOrder): Promise<{ ref: string; url: string }>;
  check(ref: string): Promise<Outcome>;
  /** Makes an open checkout unpayable and reports where it ended up (it may just have been paid) */
  close(ref: string): Promise<Outcome>;
  /** Takes the money for an `approved` checkout. Safe to repeat */
  capture(ref: string, bookingId: string): Promise<Outcome>;
}

/** A provider call that failed. Carries a short code only: response bodies can contain personal data. */
export class GatewayError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`gateway error ${status} ${code}`);
    this.name = 'GatewayError';
  }
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
/** Our booking id inside a provider field (reference_id, custom_id, note) */
export const bookingIdIn = (v: unknown): string | null => (typeof v === 'string' ? (UUID.exec(v)?.[0].toLowerCase() ?? null) : null);
