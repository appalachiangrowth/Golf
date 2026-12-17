import { BadRequestException, Injectable, Logger, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { PaymentGatewaySettings, PaymentMode, PaymentProvider, Prisma, User } from '@prisma/client';
import Stripe from 'stripe';
import { DecryptionError, EncryptionKeyError, decryptSecret, encryptSecret, maskSecret, parseEncryptionKey } from '../common/crypto.util';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExtraConfigDto, PaymentSettingsDto } from './dto';

type Extra = Partial<Record<keyof ExtraConfigDto, string>>;
type SecretColumn = 'secretKeyEnc' | 'webhookSecretEnc' | 'extraConfigEnc';

interface Credentials {
  publishableKey: string | null;
  secretKey: string | null;
  webhookSecret: string | null;
  extra: Extra;
}

export interface TestResult {
  ok: boolean;
  message: string;
}

/** extra_config fields that may be read back in the Admin Panel (everything else is write-only) */
const READABLE_EXTRA: (keyof Extra)[] = ['locationId', 'instructions'];
/** Which extra fields each provider uses */
const EXTRA_FIELDS: Record<PaymentProvider, (keyof Extra)[]> = {
  stripe: [],
  square: ['accessToken', 'locationId'],
  paypal: ['clientSecret'],
  manual: ['instructions'],
};
const NAMES: Record<PaymentProvider, string> = { stripe: 'Stripe', square: 'Square', paypal: 'PayPal', manual: 'Manual payment' };

const actorName = (u: User) => u.email ?? u.username ?? u.id;

/**
 * The owner's payment gateway credentials. Always read from PostgreSQL and
 * decrypted on demand — nothing is cached, so a saved change applies to the
 * very next checkout or webhook. Plain-text secrets never leave this service
 * except inside a Stripe client; they are never logged or returned.
 */
@Injectable()
export class PaymentSettingsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentSettingsService.name);
  /** Set by CheckoutService: closes open checkouts before their Stripe key is replaced. */
  beforeKeyChange: (() => Promise<void>) | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  onModuleInit() {
    if (!this.encryptionReady) {
      this.logger.error(`${new EncryptionKeyError().message} Payment settings cannot be saved or used until it is set in Golf-Backend/.env.`);
    }
  }

  get encryptionReady(): boolean {
    try {
      return !!parseEncryptionKey(this.config.paymentEncryptionKey);
    } catch {
      return false;
    }
  }

  /* ---------------- Encryption ---------------- */

  private encrypt(plain: string, provider: PaymentProvider, column: SecretColumn): string {
    return this.guard(() => encryptSecret(plain, parseEncryptionKey(this.config.paymentEncryptionKey), `${provider}:${column}`));
  }

  private decrypt(row: PaymentGatewaySettings, column: SecretColumn): string | null {
    const stored = row[column];
    if (!stored) return null;
    return this.guard(() => decryptSecret(stored, parseEncryptionKey(this.config.paymentEncryptionKey), `${row.provider}:${column}`));
  }

  /** Key problems are logged loudly and reported as 503 without details. */
  private guard<T>(fn: () => T): T {
    try {
      return fn();
    } catch (err) {
      if (err instanceof EncryptionKeyError || err instanceof DecryptionError) {
        this.logger.error(err.message);
        throw new ServiceUnavailableException(
          err instanceof EncryptionKeyError
            ? 'Payments are not set up on the server yet: PAYMENT_ENCRYPTION_KEY is missing or invalid.'
            : 'The saved payment keys can no longer be read. Please enter them again in Admin → Payments.',
        );
      }
      throw err;
    }
  }

  private credentials(row: PaymentGatewaySettings): Credentials {
    return {
      publishableKey: row.publishableKey,
      secretKey: this.decrypt(row, 'secretKeyEnc'),
      webhookSecret: this.decrypt(row, 'webhookSecretEnc'),
      extra: JSON.parse(this.decrypt(row, 'extraConfigEnc') ?? '{}') as Extra,
    };
  }

  /* ---------------- Runtime access ---------------- */

  row(provider: PaymentProvider) {
    return this.prisma.paymentGatewaySettings.findUnique({ where: { provider } });
  }

  activeRow() {
    return this.prisma.paymentGatewaySettings.findFirst({ where: { isEnabled: true } });
  }

  /** New Stripe client for a secret key. The only place one is created. */
  private stripe(secretKey: string): Stripe {
    return new Stripe(secretKey, { timeout: 15_000, maxNetworkRetries: 1, telemetry: false, appInfo: { name: 'Salem Golf Zone' } });
  }

  /** Stripe client built from the keys saved right now (also while payments are paused, so open checkouts can settle). */
  async getActivePaymentClient(): Promise<{ stripe: Stripe; row: PaymentGatewaySettings }> {
    const row = await this.row('stripe');
    const secret = row && this.decrypt(row, 'secretKeyEnc');
    if (!row || !secret) throw new ServiceUnavailableException('Online payment is not set up.');
    return { stripe: this.stripe(secret), row };
  }

  /** Verifies a Stripe webhook signature against the saved signing secret; throws if it doesn't match. */
  async constructStripeEvent(rawBody: Buffer, signature: string): Promise<{ event: Stripe.Event; mode: PaymentMode } | null> {
    const row = await this.row('stripe');
    const webhookSecret = row && this.decrypt(row, 'webhookSecretEnc');
    const secretKey = row && this.decrypt(row, 'secretKeyEnc');
    if (!row || !webhookSecret || !secretKey) return null;
    return { event: this.stripe(secretKey).webhooks.constructEvent(rawBody, signature, webhookSecret), mode: row.mode };
  }

  /** GET /api/payments/config — safe for the browser. */
  async publicConfig() {
    const row = await this.activeRow();
    if (!row) return { isEnabled: false, provider: null, mode: null, publishableKey: null, currency: 'usd', manualInstructions: null };
    return {
      isEnabled: true,
      provider: row.provider,
      mode: row.mode,
      publishableKey: row.publishableKey,
      currency: row.currency,
      manualInstructions: row.provider === 'manual' ? (this.credentials(row).extra.instructions ?? null) : null,
    };
  }

  /* ---------------- Admin: read ---------------- */

  async adminView() {
    const rows = await this.prisma.paymentGatewaySettings.findMany({ orderBy: { updatedAt: 'desc' } });
    return {
      encryptionReady: this.encryptionReady,
      webhookUrl: this.config.stripeWebhookUrl,
      activeProvider: rows.find((r) => r.isEnabled)?.provider ?? null,
      providers: rows.map((r) => this.view(r)),
    };
  }

  /** Flags and masked previews only. */
  private view(row: PaymentGatewaySettings) {
    let c: Credentials | null = null;
    try {
      c = this.credentials(row);
    } catch {
      /* unreadable (key missing or changed): reported through credentialsReadable */
    }
    const extra: Record<string, { isSet: boolean; value: string | null }> = {};
    for (const f of EXTRA_FIELDS[row.provider]) {
      const v = c?.extra[f];
      extra[f] = { isSet: !!v, value: v ? (READABLE_EXTRA.includes(f) ? v : maskSecret(v)) : null };
    }
    return {
      provider: row.provider,
      mode: row.mode,
      isEnabled: row.isEnabled,
      currency: row.currency,
      publishableKey: row.publishableKey,
      hasSecretKey: !!row.secretKeyEnc,
      secretKeyPreview: c?.secretKey ? maskSecret(c.secretKey) : null,
      hasWebhookSecret: !!row.webhookSecretEnc,
      webhookSecretPreview: c?.webhookSecret ? maskSecret(c.webhookSecret) : null,
      extra,
      credentialsReadable: !!c,
      lastVerifiedAt: row.lastVerifiedAt,
      updatedAt: row.updatedAt,
      updatedBy: row.updatedBy,
    };
  }

  /* ---------------- Validation ---------------- */

  /** Blank or the masked preview keeps the saved value. */
  private merge(dto: PaymentSettingsDto, saved: Credentials | null): Credentials {
    const keep = (next: string | undefined, old: string | null | undefined) => (!next || (old && next === maskSecret(old)) ? (old ?? null) : next);
    const extra: Extra = {};
    for (const f of EXTRA_FIELDS[dto.provider]) {
      const v = keep(dto.extra?.[f], saved?.extra[f]);
      if (v) extra[f] = v;
    }
    const isStripe = dto.provider === 'stripe';
    return {
      publishableKey: dto.provider === 'manual' ? null : (dto.publishableKey ?? saved?.publishableKey ?? null),
      secretKey: isStripe ? keep(dto.secretKey, saved?.secretKey) : null,
      webhookSecret: isStripe ? keep(dto.webhookSecret, saved?.webhookSecret) : null,
      extra,
    };
  }

  /** Format, prefix and mode checks. Messages never repeat what was typed. */
  private validate(provider: PaymentProvider, mode: PaymentMode, c: Credentials) {
    const fail = (m: string): never => {
      throw new BadRequestException(m);
    };
    if (provider === 'stripe') {
      const other = mode === 'live' ? 'test' : 'live';
      const check = (value: string | null, prefix: 'pk' | 'sk', label: string) => {
        if (!value) return;
        if (value.startsWith(`${prefix}_${other}_`)) fail(`This is a ${other}-mode ${label}, but ${mode} mode is selected. Enter your ${prefix}_${mode}_… key.`);
        if (prefix === 'pk' && /^(sk|rk|whsec)_/.test(value)) fail('That is a secret, not a publishable key. The publishable key starts with pk_.');
        if (!new RegExp(`^${prefix}_${mode}_[A-Za-z0-9_]{10,}$`).test(value)) fail(`The ${label} must start with ${prefix}_${mode}_ and be copied in full from Stripe.`);
      };
      check(c.publishableKey, 'pk', 'publishable key');
      check(c.secretKey, 'sk', 'secret key');
      if (c.webhookSecret && !/^whsec_[A-Za-z0-9+/=_-]{10,}$/.test(c.webhookSecret)) fail('The webhook signing secret must start with whsec_ and be copied in full from Stripe.');
      return;
    }
    for (const v of [c.publishableKey, c.extra.accessToken, c.extra.locationId, c.extra.clientSecret]) {
      if (v && !/^[\x21-\x7e]+$/.test(v)) fail('Keys cannot contain spaces or special characters. Please copy them again.');
    }
  }

  /** What is still needed before a provider can take payments. */
  private assertComplete(provider: PaymentProvider, c: Credentials) {
    if (provider === 'square' || provider === 'paypal') {
      throw new BadRequestException(`${NAMES[provider]} checkout is not available yet. Its details can be saved, but use Stripe or Manual to take payments.`);
    }
    const missing =
      provider === 'stripe'
        ? [!c.publishableKey && 'publishable key', !c.secretKey && 'secret key', !c.webhookSecret && 'webhook signing secret'].filter(Boolean)
        : [!c.extra.instructions && 'payment instructions'].filter(Boolean);
    if (missing.length) throw new BadRequestException(`Add the ${missing.join(', ')} before turning payments on.`);
  }

  /** Read-only call to Stripe. Returns plain-language results; details are never exposed. */
  private async verifyStripe(secretKey: string, mode: PaymentMode): Promise<TestResult> {
    try {
      const balance = await this.stripe(secretKey).balance.retrieve();
      if (balance.livemode !== (mode === 'live')) {
        return { ok: false, message: `Stripe says this key belongs to ${balance.livemode ? 'live' : 'test'} mode, but ${mode} mode is selected.` };
      }
      return { ok: true, message: `Connected to Stripe in ${mode} mode.` };
    } catch (err) {
      this.logger.warn(`Stripe connection test failed (${(err as { type?: string }).type ?? 'unknown error'})`);
      if (err instanceof Stripe.errors.StripeAuthenticationError) return { ok: false, message: 'Stripe rejected this secret key. Check that it was copied in full and has not been rolled or deleted.' };
      if (err instanceof Stripe.errors.StripePermissionError) return { ok: false, message: 'This key does not have enough permissions. Use your standard secret key (sk_…).' };
      if (err instanceof Stripe.errors.StripeRateLimitError) return { ok: false, message: 'Stripe is receiving too many requests. Wait a minute and try again.' };
      return { ok: false, message: 'Stripe could not be reached. Check the server’s internet connection and try again.' };
    }
  }

  /* ---------------- Admin: write ---------------- */

  private audit(
    db: Prisma.TransactionClient | PrismaService,
    user: User,
    entry: { action: 'created' | 'updated' | 'enabled' | 'disabled' | 'tested'; provider: PaymentProvider; mode: PaymentMode; changedFields?: string[]; result?: string },
  ) {
    const { action, ...rest } = entry;
    return db.auditLog.create({ data: { ...rest, action: `payment_settings.${action}`, changedFields: rest.changedFields ?? [], actorId: user.id, actor: actorName(user) } });
  }

  /** Serialises changes to the settings table. */
  private locked<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('payment_gateway_settings'))`;
      return fn(tx);
    });
  }

  /** PUT /api/admin/payment-settings */
  async save(dto: PaymentSettingsDto, user: User) {
    const row = await this.row(dto.provider);
    // If the old values can't be read (encryption key replaced), start fresh: the owner re-enters them.
    let saved: Credentials | null = null;
    if (row) {
      try {
        saved = this.credentials(row);
      } catch (err) {
        if (!this.encryptionReady) throw err;
        const needed = dto.provider === 'stripe' ? dto.secretKey && dto.webhookSecret : true;
        if (!needed) throw err;
        saved = { publishableKey: row.publishableKey, secretKey: null, webhookSecret: null, extra: {} };
      }
    }
    const next = this.merge(dto, saved);
    this.validate(dto.provider, dto.mode, next);
    if (row?.isEnabled) this.assertComplete(dto.provider, next);

    const currency = dto.currency ?? row?.currency ?? 'usd';
    const keyChanged = next.secretKey !== (saved?.secretKey ?? null);
    const extraChanged = JSON.stringify(next.extra) !== JSON.stringify(saved?.extra ?? {});
    const changed = [
      dto.mode !== (row?.mode ?? 'test') && 'mode',
      currency !== (row?.currency ?? 'usd') && 'currency',
      next.publishableKey !== (saved?.publishableKey ?? null) && 'publishable_key',
      keyChanged && 'secret_key',
      next.webhookSecret !== (saved?.webhookSecret ?? null) && 'webhook_secret',
      extraChanged && 'extra_config',
    ].filter((x): x is string => !!x);

    // A new key is checked with Stripe. While payments are on, a key that doesn't work is refused.
    let verified = row?.lastVerifiedAt ?? null;
    let check: TestResult | null = null;
    if (next.secretKey && keyChanged) {
      check = await this.verifyStripe(next.secretKey, dto.mode);
      verified = check.ok ? new Date() : null;
      if (!check.ok && row?.isEnabled) throw new BadRequestException(`Not saved, so payments keep working with your current key. ${check.message}`);
      if (saved?.secretKey) await this.beforeKeyChange?.();
    }

    const enc = (v: string | null, column: SecretColumn) => (v ? this.encrypt(v, dto.provider, column) : null);
    const data = {
      mode: dto.mode,
      currency,
      publishableKey: next.publishableKey,
      secretKeyEnc: enc(next.secretKey, 'secretKeyEnc'),
      webhookSecretEnc: enc(next.webhookSecret, 'webhookSecretEnc'),
      extraConfigEnc: enc(Object.keys(next.extra).length ? JSON.stringify(next.extra) : null, 'extraConfigEnc'),
      lastVerifiedAt: verified,
      updatedBy: actorName(user),
    };
    await this.locked(async (tx) => {
      const current = await tx.paymentGatewaySettings.findUnique({ where: { provider: dto.provider } });
      if ((current?.updatedAt.getTime() ?? 0) !== (row?.updatedAt.getTime() ?? 0)) {
        throw new BadRequestException('These settings were just changed by someone else. Reload the page and try again.');
      }
      await tx.paymentGatewaySettings.upsert({ where: { provider: dto.provider }, create: { provider: dto.provider, ...data }, update: data });
      await this.audit(tx, user, { action: row ? 'updated' : 'created', provider: dto.provider, mode: dto.mode, changedFields: changed });
    });
    this.logger.log(`Payment settings saved: ${dto.provider} (${dto.mode}) by ${actorName(user)} — ${changed.join(', ') || 'no changes'}`);
    return { ...(await this.adminView()), check };
  }

  /** PATCH /api/admin/payment-settings/enabled — turning Stripe on always re-checks the key first. */
  async setEnabled(provider: PaymentProvider, isEnabled: boolean, user: User) {
    const row = await this.row(provider);
    if (!row) throw new BadRequestException('Save your payment settings first.');
    if (isEnabled) {
      const c = this.credentials(row);
      this.assertComplete(provider, c);
      this.validate(provider, row.mode, c);
      if (provider === 'stripe') {
        const check = await this.verifyStripe(c.secretKey!, row.mode);
        if (!check.ok) throw new BadRequestException(`Payments were not turned on. ${check.message}`);
      }
    }
    await this.locked(async (tx) => {
      if (isEnabled) {
        const current = await tx.paymentGatewaySettings.findUnique({ where: { provider } });
        if (current?.updatedAt.getTime() !== row.updatedAt.getTime()) throw new BadRequestException('These settings were just changed by someone else. Reload the page and try again.');
        const others = await tx.paymentGatewaySettings.findMany({ where: { isEnabled: true, provider: { not: provider } } });
        for (const o of others) {
          await tx.paymentGatewaySettings.update({ where: { id: o.id }, data: { isEnabled: false, updatedBy: actorName(user) } });
          await this.audit(tx, user, { action: 'disabled', provider: o.provider, mode: o.mode, changedFields: ['is_enabled'] });
        }
      }
      await tx.paymentGatewaySettings.update({
        where: { provider },
        data: { isEnabled, updatedBy: actorName(user), ...(isEnabled && provider === 'stripe' ? { lastVerifiedAt: new Date() } : {}) },
      });
      await this.audit(tx, user, { action: isEnabled ? 'enabled' : 'disabled', provider, mode: row.mode, changedFields: ['is_enabled'] });
    });
    this.logger.log(`Online payments ${isEnabled ? 'ENABLED' : 'disabled'}: ${provider} (${row.mode}) by ${actorName(user)}`);
    return this.adminView();
  }

  /** POST /api/admin/payment-settings/test — unsaved keys if given, otherwise the saved ones. */
  async test(dto: PaymentSettingsDto, user: User): Promise<TestResult> {
    if (dto.provider !== 'stripe') throw new BadRequestException(`There is no connection test for ${NAMES[dto.provider]}.`);
    const row = await this.row('stripe');
    let saved: Credentials | null = null;
    if (row && !dto.secretKey) saved = this.credentials(row);
    else if (row) {
      try {
        saved = this.credentials(row);
      } catch {
        /* testing new keys doesn't need the old ones */
      }
    }
    const c = this.merge(dto, saved);
    if (!c.secretKey) throw new BadRequestException('Enter your Stripe secret key first.');
    this.validate('stripe', dto.mode, c);
    const result = await this.verifyStripe(c.secretKey, dto.mode);
    const testedSaved = !!row && c.secretKey === saved?.secretKey && dto.mode === row.mode;
    // updateMany with the same ciphertext: never marks a key verified that was replaced meanwhile
    if (testedSaved) {
      await this.prisma.$executeRaw`UPDATE "payment_gateway_settings" SET "last_verified_at" = ${result.ok ? new Date() : null} WHERE "provider" = 'stripe' AND "secret_key_enc" = ${row.secretKeyEnc}`;
    }
    await this.audit(this.prisma, user, { action: 'tested', provider: 'stripe', mode: dto.mode, result: `${result.ok ? 'passed' : 'failed'} (${testedSaved ? 'saved' : 'unsaved'} key)` });
    return result;
  }
}
