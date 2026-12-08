import { BadRequestException } from '@nestjs/common';
import { formatPhoneDisplay } from './contact.util';
import type { ContentKey } from './content.defaults';

/**
 * Minimal schema language for validating CMS sections. Every value is
 * type-checked, trimmed and length-limited; unknown fields are dropped.
 */
type Schema =
  | { t: 'str'; max: number; min?: number; url?: boolean }
  | { t: 'int'; min: number; max: number }
  | { t: 'bool' }
  | { t: 'arr'; of: Schema; max: number; min?: number }
  | { t: 'obj'; fields: Record<string, Schema> };

const str = (max: number, min = 0): Schema => ({ t: 'str', max, min });
const url = (): Schema => ({ t: 'str', max: 500, url: true });
const int = (min: number, max: number): Schema => ({ t: 'int', min, max });
const bool = (): Schema => ({ t: 'bool' });
const arr = (of: Schema, max: number, min = 0): Schema => ({ t: 'arr', of, max, min });
const obj = (fields: Record<string, Schema>): Schema => ({ t: 'obj', fields });

const label = (path: string) => path.replace(/\.(\d+)/g, ' #$1').replace(/^\./, '') || 'value';

function check(schema: Schema, value: unknown, path: string): unknown {
  switch (schema.t) {
    case 'str': {
      if (value === null || value === undefined) value = '';
      if (typeof value !== 'string') throw new BadRequestException(`${label(path)} must be text`);
      const v = value.trim();
      if (v.length < (schema.min ?? 0)) throw new BadRequestException(`${label(path)} is required`);
      if (v.length > schema.max) throw new BadRequestException(`${label(path)} must be at most ${schema.max} characters`);
      if (schema.url && v && !/^(https?:\/\/|\/)[^\s]*$/i.test(v)) {
        throw new BadRequestException(`${label(path)} must be a link starting with https:// or /`);
      }
      return v;
    }
    case 'int': {
      const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
      if (typeof n !== 'number' || !Number.isInteger(n)) throw new BadRequestException(`${label(path)} must be a whole number`);
      if (n < schema.min || n > schema.max) throw new BadRequestException(`${label(path)} must be between ${schema.min} and ${schema.max}`);
      return n;
    }
    case 'bool':
      if (typeof value !== 'boolean') throw new BadRequestException(`${label(path)} must be true or false`);
      return value;
    case 'arr': {
      if (!Array.isArray(value)) throw new BadRequestException(`${label(path)} must be a list`);
      if (value.length > schema.max) throw new BadRequestException(`${label(path)} can have at most ${schema.max} items`);
      if (value.length < (schema.min ?? 0)) throw new BadRequestException(`${label(path)} needs at least ${schema.min} item(s)`);
      return value.map((v, i) => check(schema.of, v, `${path}.${i + 1}`));
    }
    case 'obj': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadRequestException(`${label(path)} is invalid`);
      const out: Record<string, unknown> = {};
      for (const [k, s] of Object.entries(schema.fields)) out[k] = check(s, (value as Record<string, unknown>)[k], `${path}.${k}`);
      return out;
    }
  }
}

const SCHEMAS: Record<ContentKey, Schema> = {
  brand: obj({
    name: str(60, 2),
    logoTop: str(20, 1),
    logoBottom: str(24),
    tagline: str(80),
    ctaLabel: str(30, 2),
    seoTitle: str(90, 5),
    seoDescription: str(200),
  }),
  hero: obj({
    eyebrow: str(60),
    title: str(80, 2),
    accent: str(80),
    subtext: str(300),
    primaryCta: str(30, 2),
    secondaryCta: str(40),
    secondaryHref: url(),
    mediaUrl: url(),
    slides: arr({ t: 'str', max: 500, min: 1, url: true }, 30),
    slideMs: int(800, 10000),
    pills: arr(str(40, 1), 4),
  }),
  about: obj({
    eyebrow: str(80),
    title: str(80, 2),
    accent: str(80),
    paragraphs: arr(str(1200, 1), 6, 1),
    stats: arr(obj({ value: int(0, 10_000_000), suffix: str(4), label: str(40, 1) }), 4),
    imageUrl: url(),
  }),
  highlights: obj({
    eyebrow: str(80),
    title: str(80, 2),
    accent: str(80),
    intro: str(400),
    cards: arr(obj({ title: str(60, 1), text: str(400, 1), cta: str(30, 1), href: { t: 'str', max: 200, min: 1, url: true } }), 6, 1),
  }),
  games: obj({
    heroTitle: str(60, 2),
    heroAccent: str(60),
    introTitle: str(80),
    intro: str(500),
    extraTime: str(200),
  }),
  membership: obj({
    planName: str(80, 2),
    price: int(0, 100_000),
    term: str(160, 2),
    guestsPerMember: int(0, 20),
    discounts: obj({ offPeak: int(0, 1000), standard: int(0, 1000), peak: int(0, 1000) }),
    perks: arr(str(80, 1), 6),
    benefits: arr(obj({ title: str(80, 1), text: str(600, 1) }), 6),
  }),
  lessons: obj({
    heroAccent: str(60),
    analysisTitle: str(80, 2),
    analysisP1: str(1200),
    analysisP2: str(1200),
    coachName: str(60, 1),
    groups: arr(obj({ title: str(80, 1), lines: arr(str(160, 1), 10, 1) }), 10),
    packages: arr(obj({ id: str(40, 1), name: str(80, 1), price: str(60) }), 20, 1),
    skillLevels: arr(str(30, 1), 8, 1),
    times: arr(str(20, 1), 16, 1),
  }),
  contact: obj({
    address: str(300),
    mapUrl: url(),
    phone: str(40),
    email: str(120),
    whatsappNumber: str(20),
    socials: obj({ instagram: url(), facebook: url(), tiktok: url(), youtube: url(), x: url() }),
    newsletterTitle: str(160),
    newsletterText: str(300),
  }),
  hours: obj({
    days: arr(obj({ day: int(0, 6), closed: bool(), open: int(0, 23), close: int(1, 24) }), 7, 7),
    note: str(200),
  }),
  faq: obj({
    title: str(80, 2),
    items: arr(obj({ q: str(200, 3), a: str(1500, 1) }), 40),
  }),
  policies: obj({
    cancellation: str(400, 5),
    clubRental: str(200),
    additional: arr(str(300, 1), 10),
  }),
  pricing: obj({
    clubRentalFee: int(0, 1000),
    standardStartHour: int(0, 23),
    peakStartHour: int(0, 24),
  }),
};

/** Validates & cleans one section; throws 400 with a readable message. */
export function validateSection(key: ContentKey, input: unknown): Record<string, unknown> {
  const data = check(SCHEMAS[key], input, '') as Record<string, unknown>;

  // cross-field rules
  if (key === 'hours') {
    const days = data.days as { day: number; closed: boolean; open: number; close: number }[];
    const seen = new Set(days.map((d) => d.day));
    if (seen.size !== 7) throw new BadRequestException('Opening hours need exactly one entry for each day of the week');
    for (const d of days) {
      if (!d.closed && d.close <= d.open) throw new BadRequestException(`Closing time must be after opening time (${DAY_NAMES[d.day]})`);
    }
    days.sort((a, b) => a.day - b.day);
  }
  if (key === 'pricing' && (data.peakStartHour as number) < (data.standardStartHour as number)) {
    throw new BadRequestException('Peak must start at or after the Standard band');
  }
  if (key === 'lessons') {
    const ids = (data.packages as { id: string }[]).map((p) => p.id);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Each lesson package needs a unique id');
  }
  if (key === 'contact') {
    const email = data.email as string;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Business email must be a valid email address');
    data.email = email.trim().toLowerCase();
    const phone = (data.phone as string).trim();
    if (phone) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15 || /[^\d\s()+.\-]/.test(phone)) {
        throw new BadRequestException('Business phone must be a valid phone number, e.g. (540) 378-6402');
      }
      data.phone = formatPhoneDisplay(phone);
    }
    data.address = (data.address as string).trim();
    data.whatsappNumber = (data.whatsappNumber as string).replace(/\D/g, '');
  }
  return data;
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
