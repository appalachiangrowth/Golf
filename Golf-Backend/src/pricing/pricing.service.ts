import { Injectable } from '@nestjs/common';
import { LATE_CANCELLATION_HOURS, MAX_DURATION_HOURS, MIN_DURATION_HOURS, RATE_BAND_LABEL, RateBand } from '../common/business.constants';
import { AppConfigService } from '../config/app-config.service';
import { SettingsService } from '../content/settings.service';

export interface QuoteInput {
  /** standard / off-peak price per hour */
  hourlyRate: number;
  /** price per hour from the peak start hour (null/undefined = hourlyRate) */
  peakRate?: number | null;
  startHour: number;
  durationHours: number;
  clubRental: boolean;
  isMember: boolean;
}

export interface HourLine {
  hour: number;
  band: RateBand;
  rate: number;
  discount: number;
}

export interface Quote {
  /** standard rate per hour */
  hourlyRate: number;
  /** peak rate per hour (equals hourlyRate when the room has no peak price) */
  peakRate: number;
  durationHours: number;
  /** sum of each hour's rate */
  roomSubtotal: number;
  clubRental: number;
  /** room + club rental */
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  peakHours: number;
  membershipApplied: boolean;
  lines: HourLine[];
}

/**
 * Single source of truth for prices — used by the website (via the API),
 * the WhatsApp bot and the Admin Panel. Band hours, club fee and member
 * discounts come from the editable settings.
 */
@Injectable()
export class PricingService {
  constructor(
    private readonly config: AppConfigService,
    private readonly settings: SettingsService,
  ) {}

  rateBand(hour: number): RateBand {
    const p = this.settings.get('pricing');
    if (hour >= p.peakStartHour) return 'peak';
    if (hour >= p.standardStartHour) return 'standard';
    return 'offPeak';
  }

  bandLabel(hour: number): string {
    return RATE_BAND_LABEL[this.rateBand(hour)];
  }

  memberDiscount(band: RateBand): number {
    return this.settings.get('membership').discounts[band];
  }

  /**
   * Hour-by-hour pricing: each hour costs the room's standard or peak rate,
   * and members get the band's flat discount (never more than that hour's
   * rate). e.g. 16:00–18:00 with $20/$15 discounts → $35 off.
   */
  quote(input: QuoteInput): Quote {
    const peakRate = input.peakRate ?? input.hourlyRate;
    const lines: HourLine[] = [];
    let discountAmount = 0;
    let peakHours = 0;
    let roomSubtotal = 0;
    for (let h = input.startHour; h < input.startHour + input.durationHours; h++) {
      const band = this.rateBand(h);
      const rate = band === 'peak' ? peakRate : input.hourlyRate;
      if (band === 'peak') peakHours++;
      const discount = input.isMember ? Math.min(this.memberDiscount(band), rate) : 0;
      discountAmount += discount;
      roomSubtotal += rate;
      lines.push({ hour: h, band, rate, discount });
    }
    const clubRental = input.clubRental ? this.settings.clubRentalFee : 0;
    const subtotal = roomSubtotal + clubRental;
    return {
      hourlyRate: input.hourlyRate,
      peakRate,
      durationHours: input.durationHours,
      roomSubtotal,
      clubRental,
      subtotal,
      discountAmount,
      totalAmount: Math.max(0, subtotal - discountAmount),
      peakHours,
      membershipApplied: input.isMember && discountAmount > 0,
      lines,
    };
  }

  /** Public pricing rules (returned by GET /api/rooms). */
  rules() {
    const p = this.settings.get('pricing');
    const m = this.settings.get('membership');
    return {
      currency: 'USD',
      timeZone: this.config.timeZone,
      hours: this.settings.get('hours').days,
      durationLimits: { min: MIN_DURATION_HOURS, max: MAX_DURATION_HOURS },
      clubRentalFee: p.clubRentalFee,
      bands: {
        offPeak: { label: RATE_BAND_LABEL.offPeak, fromHour: 0, toHour: p.standardStartHour - 1 },
        standard: { label: RATE_BAND_LABEL.standard, fromHour: p.standardStartHour, toHour: p.peakStartHour - 1 },
        peak: { label: RATE_BAND_LABEL.peak, fromHour: p.peakStartHour, toHour: 23 },
      },
      memberHourlyDiscount: { ...m.discounts },
      membership: { planName: m.planName, price: m.price, term: m.term, perks: m.perks },
      cancellation: { lateWithinHours: LATE_CANCELLATION_HOURS, policy: this.settings.cancellationPolicy },
    };
  }
}
