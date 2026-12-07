import { Injectable } from '@nestjs/common';
import {
  CANCELLATION_POLICY,
  CLOSE_HOUR,
  CLUB_RENTAL_FEE,
  DURATIONS,
  LAST_START_HOUR,
  LATE_CANCELLATION_HOURS,
  MEMBER_HOURLY_DISCOUNT,
  MEMBERSHIP_PERKS,
  MEMBERSHIP_PLAN_NAME,
  MEMBERSHIP_PRICE,
  MEMBERSHIP_TERM,
  OPEN_HOUR,
  PEAK_START_HOUR,
  RATE_BAND_LABEL,
  RateBand,
  STANDARD_START_HOUR,
} from '../common/business.constants';
import { AppConfigService } from '../config/app-config.service';

export interface QuoteInput {
  hourlyRate: number;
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
  hourlyRate: number;
  durationHours: number;
  /** hourly rate × hours */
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
 * the WhatsApp bot and the admin endpoints.
 */
@Injectable()
export class PricingService {
  constructor(private readonly config: AppConfigService) {}

  rateBand(hour: number): RateBand {
    if (hour >= PEAK_START_HOUR) return 'peak';
    if (hour >= STANDARD_START_HOUR) return 'standard';
    return 'offPeak';
  }

  bandLabel(hour: number): string {
    return RATE_BAND_LABEL[this.rateBand(hour)];
  }

  /**
   * Hour-by-hour pricing. Members get $20 off/hr before 17:00 and $15 off/hr
   * from 17:00, e.g. 16:00–18:00 → $20 + $15 = $35 off. A discount never
   * exceeds the room's hourly rate.
   */
  quote(input: QuoteInput): Quote {
    const lines: HourLine[] = [];
    let discountAmount = 0;
    let peakHours = 0;
    for (let h = input.startHour; h < input.startHour + input.durationHours; h++) {
      const band = this.rateBand(h);
      if (band === 'peak') peakHours++;
      const discount = input.isMember ? Math.min(MEMBER_HOURLY_DISCOUNT[band], input.hourlyRate) : 0;
      discountAmount += discount;
      lines.push({ hour: h, band, rate: input.hourlyRate, discount });
    }
    const roomSubtotal = input.hourlyRate * input.durationHours;
    const clubRental = input.clubRental ? CLUB_RENTAL_FEE : 0;
    const subtotal = roomSubtotal + clubRental;
    return {
      hourlyRate: input.hourlyRate,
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
    return {
      currency: 'USD',
      timeZone: this.config.timeZone,
      openHour: OPEN_HOUR,
      lastStartHour: LAST_START_HOUR,
      closeHour: CLOSE_HOUR,
      durations: [...DURATIONS],
      clubRentalFee: CLUB_RENTAL_FEE,
      bands: {
        offPeak: { label: RATE_BAND_LABEL.offPeak, fromHour: 0, toHour: STANDARD_START_HOUR - 1 },
        standard: { label: RATE_BAND_LABEL.standard, fromHour: STANDARD_START_HOUR, toHour: PEAK_START_HOUR - 1 },
        peak: { label: RATE_BAND_LABEL.peak, fromHour: PEAK_START_HOUR, toHour: 23 },
      },
      memberHourlyDiscount: { ...MEMBER_HOURLY_DISCOUNT },
      membership: {
        planName: MEMBERSHIP_PLAN_NAME,
        price: MEMBERSHIP_PRICE,
        term: MEMBERSHIP_TERM,
        perks: MEMBERSHIP_PERKS,
      },
      cancellation: { lateWithinHours: LATE_CANCELLATION_HOURS, policy: CANCELLATION_POLICY },
    };
  }
}
