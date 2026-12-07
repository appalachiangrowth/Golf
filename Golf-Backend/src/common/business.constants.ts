/**
 * Lucky Shot business rules — shared by the REST API, the WhatsApp bot and
 * the reminder cron. These mirror `src/data/lounge.ts` in the website.
 */

/** First bookable start hour (10:00). */
export const OPEN_HOUR = 10;
/** Last bookable start hour (22:00). */
export const LAST_START_HOUR = 22;
/** Venue closes at 23:00 — a booking may not run past this. */
export const CLOSE_HOUR = 23;
/** Allowed booking lengths, in hours. */
export const DURATIONS = [1, 2, 3] as const;

/** Pricing bands for the member hourly discount. */
export const STANDARD_START_HOUR = 12; // 12:00 – 16:59
export const PEAK_START_HOUR = 17; //     17:00 onwards

export type RateBand = 'offPeak' | 'standard' | 'peak';

export const RATE_BAND_LABEL: Record<RateBand, string> = {
  offPeak: 'Off-Peak',
  standard: 'Standard',
  peak: 'Peak',
};

/** Dollars off per hour for active members, by band. */
export const MEMBER_HOURLY_DISCOUNT: Record<RateBand, number> = {
  offPeak: 20,
  standard: 20,
  peak: 15,
};

/** Flat club rental add-on per booking. */
export const CLUB_RENTAL_FEE = 10;

export const MEMBERSHIP_PLAN_NAME = 'Annual Club Membership';
export const MEMBERSHIP_PRICE = 500;
export const MEMBERSHIP_TERM = 'One Year Membership from date of purchase';
export const MEMBERSHIP_PERKS = ['Up to 2 Guests Per Member', '$15 Off Per Hour at Peak Times'];

/** Cancellations closer than this to the start time are flagged as late. */
export const LATE_CANCELLATION_HOURS = 3;
export const CANCELLATION_POLICY =
  'We reserve the right to charge for 1 hour if the reservation is not canceled 3 hours prior to starting time.';

/** How far ahead (days) a booking may be made. */
export const DEFAULT_MAX_ADVANCE_DAYS = 60;

export const BRAND_NAME = 'Lucky Shot';
