import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_MAX_ADVANCE_DAYS } from '../common/business.constants';

/** Typed access to environment variables. */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService) {}

  private str(key: string, fallback = ''): string {
    const v = this.config.get<string>(key);
    return v === undefined || v === null || v === '' ? fallback : String(v).trim();
  }

  get port(): number {
    return Number(this.str('PORT', '4000')) || 4000;
  }

  get frontendUrl(): string {
    return this.str('FRONTEND_URL', 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
  }

  get corsOrigins(): string[] {
    return this.str('FRONTEND_URL', 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim().replace(/\/$/, ''))
      .filter(Boolean);
  }

  /** IANA time zone of the venue, e.g. America/New_York */
  get timeZone(): string {
    return this.str('BUSINESS_TIMEZONE', 'America/New_York');
  }

  get maxAdvanceDays(): number {
    return Number(this.str('MAX_ADVANCE_DAYS', String(DEFAULT_MAX_ADVANCE_DAYS))) || DEFAULT_MAX_ADVANCE_DAYS;
  }

  /** Secret used to sign login tokens (JWT). */
  get jwtSecret(): string {
    return this.str('JWT_SECRET');
  }

  /** Token lifetime, e.g. 7d, 12h */
  get jwtExpiresIn(): string {
    return this.str('JWT_EXPIRES_IN', '7d');
  }

  get isProduction(): boolean {
    return this.str('NODE_ENV') === 'production';
  }

  /** Folder for images/videos uploaded in the Admin Panel (served at /uploads). */
  /**
   * Where Admin Panel uploads are stored. A relative UPLOAD_DIR is resolved from
   * the backend folder itself (Golf/Golf-Backend), not from wherever the process
   * was started, so photos never "disappear" when PM2 or a terminal starts the
   * API from another folder.
   */
  get uploadDir(): string {
    const dir = this.str('UPLOAD_DIR', 'uploads');
    const path = require('path') as typeof import('path');
    // this file lives in <backend>/src/config (ts) or <backend>/dist/config (built)
    return path.resolve(__dirname, '..', '..', dir);
  }

  get trustProxy(): boolean {
    return ['1', 'true', 'yes'].includes(this.str('TRUST_PROXY', 'false').toLowerCase());
  }

  /* ---------------- Online payments ---------------- */

  /** 32-byte key that encrypts the gateway credentials saved in Admin → Payments. */
  get paymentEncryptionKey(): string {
    return this.str('PAYMENT_ENCRYPTION_KEY');
  }

  /**
   * Webhook address the owner pastes into Stripe, Square or PayPal. Square signs this exact
   * address, so it must match what is entered there character for character.
   */
  webhookUrl(provider: 'stripe' | 'square' | 'paypal'): string {
    const base = this.str('PAYMENT_WEBHOOK_BASE_URL', 'https://salemgolfzone.com/api/webhooks').replace(/\/+$/, '');
    return (provider === 'stripe' && this.str('STRIPE_WEBHOOK_URL')) || `${base}/${provider}`;
  }

  /* ---------------- WhatsApp Cloud API ---------------- */

  get whatsappToken(): string {
    return this.str('WHATSAPP_ACCESS_TOKEN', this.str('WHATSAPP_TOKEN'));
  }

  get whatsappPhoneNumberId(): string {
    return this.str('WHATSAPP_PHONE_NUMBER_ID');
  }

  get whatsappVerifyToken(): string {
    return this.str('WHATSAPP_VERIFY_TOKEN');
  }

  /** Optional — enables X-Hub-Signature-256 verification of webhook calls. */
  get whatsappAppSecret(): string {
    return this.str('WHATSAPP_APP_SECRET');
  }

  get whatsappApiVersion(): string {
    return this.str('WHATSAPP_API_VERSION', 'v21.0');
  }

  get whatsappConfigured(): boolean {
    return !!this.whatsappToken && !!this.whatsappPhoneNumberId;
  }

  /** Language code for approved message templates. */
  get whatsappTemplateLang(): string {
    return this.str('WHATSAPP_TEMPLATE_LANG', 'en_US');
  }

  /**
   * Optional approved template names for business-initiated messages
   * (needed when the guest has not messaged you in the last 24 hours).
   */
  template(kind: 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED' | 'BOOKING_REMINDER' | 'MEMBERSHIP_ACTIVATED' | 'LESSON_RECEIVED'): string {
    return this.str(`WHATSAPP_TEMPLATE_${kind}`);
  }
}
