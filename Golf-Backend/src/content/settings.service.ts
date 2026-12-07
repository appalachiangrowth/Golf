import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CONTENT_KEYS, ContentKey, DEFAULT_CONTENT, SiteContentData } from './content.defaults';
import { validateSection } from './content.schema';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Stored values win; missing fields fall back to defaults (arrays are replaced whole). */
function merge<T>(defaults: T, stored: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(stored)) return (stored === undefined ? defaults : (stored as T)) ?? defaults;
  const out: Record<string, unknown> = { ...defaults };
  for (const [k, v] of Object.entries(stored)) {
    if (!(k in out)) continue;
    const d = (defaults as Record<string, unknown>)[k];
    out[k] = isPlainObject(d) ? merge(d, v) : Array.isArray(d) ? (Array.isArray(v) ? v : d) : typeof v === typeof d ? v : d;
  }
  return out as T;
}

export interface DayHours {
  closed: boolean;
  /** first bookable start hour */
  open: number;
  /** a session must end by this hour */
  close: number;
  /** last bookable start hour */
  lastStart: number;
}

/**
 * Website content + business settings (opening hours, club fee, pricing
 * bands, membership price & discounts, policy text). Cached in memory and
 * refreshed on every save, so the booking engine reads them synchronously.
 */
@Injectable()
export class SettingsService implements OnModuleInit {
  private readonly logger = new Logger(SettingsService.name);
  private cache: SiteContentData = structuredClone(DEFAULT_CONTENT);
  private updatedAt: Record<string, Date> = {};

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.reload();
  }

  async reload() {
    const rows = await this.prisma.siteContent.findMany();
    const next = structuredClone(DEFAULT_CONTENT) as Record<string, unknown>;
    for (const row of rows) {
      if (!(CONTENT_KEYS as string[]).includes(row.key)) continue;
      next[row.key] = merge((DEFAULT_CONTENT as Record<string, unknown>)[row.key], row.data);
      this.updatedAt[row.key] = row.updatedAt;
    }
    this.cache = next as SiteContentData;
  }

  all(): SiteContentData {
    return this.cache;
  }

  get<K extends ContentKey>(key: K): SiteContentData[K] {
    return this.cache[key];
  }

  lastUpdated(): Record<string, Date> {
    return { ...this.updatedAt };
  }

  async update<K extends ContentKey>(key: K, input: unknown, updatedBy?: string): Promise<SiteContentData[K]> {
    const data = validateSection(key, input) as Prisma.InputJsonValue;
    await this.prisma.siteContent.upsert({
      where: { key },
      create: { key, data, updatedBy: updatedBy ?? null },
      update: { data, updatedBy: updatedBy ?? null },
    });
    await this.reload();
    this.logger.log(`Content "${key}" updated${updatedBy ? ` by ${updatedBy}` : ''}`);
    return this.get(key);
  }

  async reset<K extends ContentKey>(key: K): Promise<SiteContentData[K]> {
    await this.prisma.siteContent.deleteMany({ where: { key } });
    delete this.updatedAt[key];
    await this.reload();
    return this.get(key);
  }

  /* ---------------- business helpers ---------------- */

  get brandName(): string {
    return this.cache.brand.name;
  }

  get cancellationPolicy(): string {
    return this.cache.policies.cancellation;
  }

  get clubRentalFee(): number {
    return this.cache.pricing.clubRentalFee;
  }

  clubRentalText(): string {
    return this.cache.policies.clubRental.replace('{fee}', `$${this.clubRentalFee}`);
  }

  /** Opening hours for a business date (YYYY-MM-DD). */
  hoursFor(dateKey: string): DayHours {
    const [y, m, d] = dateKey.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const h = this.cache.hours.days.find((x) => x.day === weekday) ?? { closed: false, open: 10, close: 23 };
    return { closed: h.closed, open: h.open, close: h.close, lastStart: h.close - 1 };
  }
}
