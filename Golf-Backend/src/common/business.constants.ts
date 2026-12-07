/**
 * Fixed business rules. Everything an admin can change (opening hours,
 * club rental fee, pricing bands, membership price & discounts, policy
 * wording) lives in the SiteContent table — see content/content.defaults.ts.
 */

/** Absolute limits for a single booking's length (each room sets its own min/max inside these). */
export const MIN_DURATION_HOURS = 1;
export const MAX_DURATION_HOURS = 6;

export type RateBand = 'offPeak' | 'standard' | 'peak';

export const RATE_BAND_LABEL: Record<RateBand, string> = {
  offPeak: 'Off-Peak',
  standard: 'Standard',
  peak: 'Peak',
};

/** Cancellations closer than this to the start time are flagged as late. */
export const LATE_CANCELLATION_HOURS = 3;

/** How far ahead (days) a booking may be made. */
export const DEFAULT_MAX_ADVANCE_DAYS = 60;

/** Prefix for new booking codes (SGZ-1042). Older bookings keep their original codes. */
export const BOOKING_CODE_PREFIX = 'SGZ';
