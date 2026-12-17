import { BadRequestException, Injectable, Logger, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { PaymentGatewaySettings, PaymentMode, PaymentProvider, Prisma, User } from '@prisma/client';
import { DecryptionError, EncryptionKeyError, decryptSecret, encryptSecret, maskSecret, parseEncryptionKey } from '../common/crypto.util';
import { AppConfigService } from '../config/app-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { ExtraConfigDto, PaymentSettingsDto } from './dto';
import { OnlineProvider, PaymentGateway, TestResult, isOnline } from './gateways/gateway.types';
import { PayPalGateway } from './gateways/paypal.gateway';
import { SquareGateway } from './gateways/square.gateway';
import { StripeGateway } from './gateways/stripe.gateway';

type Extra = Partial<Record<keyof ExtraConfigDto, string>>;
type SecretColumn = 'secretKeyEnc' | 'webhookSecretEnc' | 'extraConfigEnc';

interface Credentials {
  publishableKey: string | null;
  secretKey: string | null;
  webhookSecret: string | null;
  extra: Extra;
}

interface Gateways {
  stripe: StripeGateway;
  square: SquareGateway;
  paypal: PayPalGateway;
}

/** extra_config fields that may be read back in the Admin Panel (everything else is write-only) */
const READABLE_EXTRA: (keyof Extra)[] = ['locationId', 'webhookId', 'instructions'];
/** Which extra fields each provider uses */
const EXTRA_FIELDS: Record<PaymentProvider, (keyof Extra)[]> = {
  stripe: [],
  square: ['accessToken', 'locationId'],
  paypal: ['clientSecret', 'webhookId'],
  manual: ['instructions'],
};
/** Values that decide which provider account is charged */
const ACCOUNT_FIELDS: ((c: Credentials) => string | null)[] = [
  (c) => c.secretKey,
  (c) => c.extra.accessToken ?? null,
  (c) => c.extra.locationId ?? null,
  (c) => c.extra.clientSecret ?? null,
  (c) => (c.extra.clientSecret ? c.publishableKey : null), // PayPal client ID
];
const NAMES: Record<PaymentProvider, string> = { stripe: 'Stripe', square: 'Square', paypal: 'PayPal', manual: 'Manual payment' };

const actorName = (u: User) => u.email ?? u.username ?? u.id;

/**
 * The owner's payment gateway credentials. Always read from PostgreSQL and
 * decrypted on demand — nothing is cached, so a saved change applies to the
 * very next checkout or webhook. Plain-text secrets never leave this service
 * except inside a gateway client; they are never logged or returned.
 */
@Injectable()
export class PaymentSettingsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentSettingsService.name);
  /** Set by CheckoutService: settles open checkouts before the account they belong to is replaced. */
  beforeKeyChange: ((provider: OnlineProvider) => Promise<void>) | null = null;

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

  /** Null while the keys needed to call the provider are incomplete. The only place gateway clients are created. */
  private build(provider: OnlineProvider, mode: PaymentMode, c: Credentials): PaymentGateway | null {
    switch (provider) {
      case 'stripe':
        return c.secretKey ? new StripeGateway({ secretKey: c.secretKey, webhookSecret: c.webhookSecret }, mode) : null;
      case 'square':
        return c.extra.accessToken && c.extra.locationId
          ? new SquareGateway({ accessToken: c.extra.accessToken, locationId: c.extra.locationId, signatureKey: c.webhookSecret }, mode)
          : null;
      case 'paypal':
        return c.publishableKey && c.extra.clientSecret
          ? new PayPalGateway({ clientId: c.publishableKey, clientSecret: c.extra.clientSecret, webhookId: c.extra.webhookId ?? null }, mode, this.config.webhookUrl('paypal'))
          : null;
    }
  }

  /**
   * Client built from the credentials saved right now, or null when none are saved.
   * Also works while a provider is switched off, so its open checkouts can still settle.
   */
  async gateway<P extends OnlineProvider>(provider: P): Promise<Gateways[P] | null> {
    const row = await this.row(provider);
    return row && (this.build(provider, row.mode, this.credentials(row)) as Gateways[P] | null);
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
      webhookUrls: { stripe: this.config.webhookUrl('stripe'), square: this.config.webhookUrl('square'), paypal: this.config.webhookUrl('paypal') },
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
    return {
      publishableKey: dto.provider === 'manual' ? null : (dto.publishableKey ?? saved?.publishableKey ?? null),
      secretKey: dto.provider === 'stripe' ? keep(dto.secretKey, saved?.secretKey) : null,
      webhookSecret: dto.provider === 'stripe' || dto.provider === 'square' ? keep(dto.webhookSecret, saved?.webhookSecret) : null,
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
    for (const v of [c.publishableKey, c.webhookSecret, c.extra.accessToken, c.extra.locationId, c.extra.clientSecret, c.extra.webhookId]) {
      if (v && !/^[\x21-\x7e]+$/.test(v)) fail('Keys cannot contain spaces or special characters. Please copy them again.');
    }
    if (c.extra.accessToken?.startsWith('sq0') || c.extra.accessToken?.startsWith('sandbox-sq0')) fail('That is a Square application ID or secret, not an access token. The access token is on the Credentials page of your Square application.');
    if (c.extra.webhookId && !/^[A-Za-z0-9]{10,64}$/.test(c.extra.webhookId)) fail('The PayPal Webhook ID has only letters and numbers. Copy it from the webhook list of your PayPal app.');
  }

  /** What is still needed before a provider can take payments. */
  private assertComplete(provider: PaymentProvider, c: Credentials) {
    const needed: Record<PaymentProvider, [unknown, string][]> = {
      stripe: [[c.publishableKey, 'publishable key'], [c.secretKey, 'secret key'], [c.webhookSecret, 'webhook signing secret']],
      square: [[c.extra.accessToken, 'access token'], [c.extra.locationId, 'location ID'], [c.webhookSecret, 'webhook signature key']],
      paypal: [[c.publishableKey, 'client ID'], [c.extra.clientSecret, 'client secret'], [c.extra.webhookId, 'webhook ID']],
      manual: [[c.extra.instructions, 'payment instructions']],
    };
    const missing = needed[provider].filter(([v]) => !v).map(([, label]) => label);
    if (missing.length) throw new BadRequestException(`Add the ${missing.join(', ')} before turning payments on.`);
  }

  /** Read-only call to the provider. Returns plain-language results; details are never exposed. */
  private async verify(gateway: PaymentGateway, currency: string): Promise<TestResult> {
    const result = await gateway.test(currency);
    if (!result.ok) this.logger.warn(`${NAMES[gateway.provider]} connection test failed (${gateway.mode} mode)`);
    return result;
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
        const entered: Record<PaymentProvider, unknown> = {
          stripe: dto.secretKey && dto.webhookSecret,
          square: dto.extra?.accessToken && dto.extra.locationId && dto.webhookSecret,
          paypal: dto.extra?.clientSecret && dto.extra.webhookId,
          manual: true,
        };
        if (!entered[dto.provider]) throw err;
        saved = { publishableKey: row.publishableKey, secretKey: null, webhookSecret: null, extra: {} };
      }
    }
    const next = this.merge(dto, saved);
    this.validate(dto.provider, dto.mode, next);
    if (row?.isEnabled) this.assertComplete(dto.provider, next);

    const currency = dto.currency ?? row?.currency ?? 'usd';
    const modeChanged = dto.mode !== (row?.mode ?? 'test');
    const keyChanged = next.secretKey !== (saved?.secretKey ?? null);
    const extraChanged = JSON.stringify(next.extra) !== JSON.stringify(saved?.extra ?? {});
    const changed = [
      modeChanged && 'mode',
      currency !== (row?.currency ?? 'usd') && 'currency',
      next.publishableKey !== (saved?.publishableKey ?? null) && 'publishable_key',
      keyChanged && 'secret_key',
      next.webhookSecret !== (saved?.webhookSecret ?? null) && 'webhook_secret',
      extraChanged && 'extra_config',
    ].filter((x): x is string => !!x);

    // New credentials are checked with the provider. While payments are on, ones that don't work are refused.
    let verified = row?.lastVerifiedAt ?? null;
    let check: TestResult | null = null;
    if (isOnline(dto.provider)) {
      const accountChanged = (modeChanged && !!row) || ACCOUNT_FIELDS.some((f) => f(next) !== (saved ? f(saved) : null));
      const gateway = this.build(dto.provider, dto.mode, next);
      if (accountChanged || extraChanged || changed.includes('currency')) {
        check = gateway && (await this.verify(gateway, currency));
        verified = check?.ok ? new Date() : null;
        if (check && !check.ok && row?.isEnabled) throw new BadRequestException(`Not saved, so payments keep working with your current settings. ${check.message}`);
      }
      if (accountChanged && saved) await this.beforeKeyChange?.(dto.provider);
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

  /** PATCH /api/admin/payment-settings/enabled — turning a provider on always re-checks its credentials first. */
  async setEnabled(provider: PaymentProvider, isEnabled: boolean, user: User) {
    const row = await this.row(provider);
    if (!row) throw new BadRequestException('Save your payment settings first.');
    if (isEnabled) {
      const c = this.credentials(row);
      this.assertComplete(provider, c);
      this.validate(provider, row.mode, c);
      if (isOnline(provider)) {
        const check = await this.verify(this.build(provider, row.mode, c)!, row.currency);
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
        data: { isEnabled, updatedBy: actorName(user), ...(isEnabled && isOnline(provider) ? { lastVerifiedAt: new Date() } : {}) },
      });
      await this.audit(tx, user, { action: isEnabled ? 'enabled' : 'disabled', provider, mode: row.mode, changedFields: ['is_enabled'] });
    });
    this.logger.log(`Online payments ${isEnabled ? 'ENABLED' : 'disabled'}: ${provider} (${row.mode}) by ${actorName(user)}`);
    return this.adminView();
  }

  /** POST /api/admin/payment-settings/test — unsaved keys if given, otherwise the saved ones. */
  async test(dto: PaymentSettingsDto, user: User): Promise<TestResult> {
    if (!isOnline(dto.provider)) throw new BadRequestException(`There is no connection test for ${NAMES[dto.provider]}.`);
    const row = await this.row(dto.provider);
    let saved: Credentials | null = null;
    if (row) {
      try {
        saved = this.credentials(row);
      } catch (err) {
        // testing new keys doesn't need the old ones
        if (!dto.secretKey && !dto.extra?.accessToken && !dto.extra?.clientSecret) throw err;
      }
    }
    const c = this.merge(dto, saved);
    this.validate(dto.provider, dto.mode, c);
    const gateway = this.build(dto.provider, dto.mode, c);
    if (!gateway) throw new BadRequestException(`Enter your ${NAMES[dto.provider]} keys first.`);
    const currency = dto.currency ?? row?.currency ?? 'usd';
    const result = await this.verify(gateway, currency);
    const testedSaved = !!row && dto.mode === row.mode && currency === row.currency && JSON.stringify(c) === JSON.stringify(saved);
    // matched on the ciphertext: never marks keys verified that were replaced meanwhile
    if (testedSaved) {
      await this.prisma.$executeRaw`
        UPDATE "payment_gateway_settings" SET "last_verified_at" = ${result.ok ? new Date() : null}
        WHERE "id" = ${row.id}::uuid AND "secret_key_enc" IS NOT DISTINCT FROM ${row.secretKeyEnc} AND "extra_config_enc" IS NOT DISTINCT FROM ${row.extraConfigEnc}`;
    }
    await this.audit(this.prisma, user, { action: 'tested', provider: dto.provider, mode: dto.mode, result: `${result.ok ? 'passed' : 'failed'} (${testedSaved ? 'saved' : 'unsaved'} key)` });
    return result;
  }
}
