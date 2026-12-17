import { BadRequestException } from '@nestjs/common';
import { BookingSource, BookingStatus, Prisma } from '@prisma/client';
import { isDateKey } from '../common/time.util';

/**
 * PAID — paid online · PENDING — online checkout still open
 * MANUAL — pays by Zelle / bank transfer · UNPAID — anything else not collected yet
 */
export const PAYMENT_FILTERS = ['PAID', 'PENDING', 'MANUAL', 'UNPAID'] as const;
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];

export interface BookingFilters {
  search?: string;
  /** One day. Wins over dateFrom / dateTo. */
  date?: string;
  /** Inclusive; either end may be left open */
  dateFrom?: string;
  dateTo?: string;
  status?: BookingStatus;
  roomId?: string;
  source?: BookingSource;
  paymentStatus?: PaymentFilter;
}

const PAYMENT_WHERE: Record<PaymentFilter, Prisma.BookingWhereInput> = {
  PAID: { paymentStatus: 'PAID' },
  PENDING: { paymentStatus: 'PENDING' },
  MANUAL: { paymentStatus: 'UNPAID', paymentProvider: 'manual' },
  // NOT alone would drop rows without a provider (NULL in SQL)
  UNPAID: { paymentStatus: 'UNPAID', OR: [{ paymentProvider: null }, { paymentProvider: { not: 'manual' } }] },
};

/** Prisma passes % and _ through to LIKE, where they are wildcards. */
const literal = (s: string) => s.replace(/[\\%_]/g, '\\$&');

/** Guest name (every word must match), booking code, or any part of the phone number. */
export function searchWhere(input: string): Prisma.BookingWhereInput | null {
  // eslint-disable-next-line no-control-regex
  const text = input.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const like = (s: string) => ({ contains: literal(s), mode: 'insensitive' as const });

  const or: Prisma.BookingWhereInput[] = [
    { bookingCode: like(text.replace(/ /g, '-')) },
    { user: { AND: text.split(' ').map((word) => ({ OR: [{ firstName: like(word) }, { lastName: like(word) }] })) } },
  ];
  // "+1 (555) 123-4567", "555 123" … phones are stored as +15551234567
  const digits = text.replace(/\D/g, '').replace(/^00/, '');
  if (digits.length >= 3 && /^[\d\s()+.-]+$/.test(text)) or.push({ user: { phone: { contains: digits } } });
  return { OR: or };
}

export function bookingWhere(f: BookingFilters): Prisma.BookingWhereInput {
  for (const key of ['date', 'dateFrom', 'dateTo'] as const) {
    if (f[key] && !isDateKey(f[key])) throw new BadRequestException(`${key} must be a valid YYYY-MM-DD date`);
  }
  if (!f.date && f.dateFrom && f.dateTo && f.dateFrom > f.dateTo) {
    throw new BadRequestException('dateFrom must not be after dateTo');
  }

  const and: Prisma.BookingWhereInput[] = [];
  if (f.date) and.push({ bookingDate: f.date });
  else {
    if (f.dateFrom) and.push({ bookingDate: { gte: f.dateFrom } });
    if (f.dateTo) and.push({ bookingDate: { lte: f.dateTo } });
  }
  if (f.status) and.push({ status: f.status });
  if (f.roomId) and.push({ roomId: f.roomId });
  if (f.source) and.push({ source: f.source });
  if (f.paymentStatus) and.push(PAYMENT_WHERE[f.paymentStatus]);
  const search = f.search ? searchWhere(f.search) : null;
  if (search) and.push(search);
  return { AND: and };
}
