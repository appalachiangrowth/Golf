/** Website id for a simulator room: "bay-1" for API slug "room-1", otherwise the slug itself */
export type BayId = string;
export type PlanId = "member";
export type BillingCycle = "monthly" | "annual";
export type ClubId = "driver" | "7-iron" | "pw";
/** Time-of-day pricing band used for the hourly member discount. */
export type RateBand = "offPeak" | "standard" | "peak";

export interface Bay {
  id: BayId;
  /** API slug, e.g. room-1 */
  slug: string;
  shortName: string;
  name: string;
  description: string;
  /** uploaded / linked photo, if any */
  imageUrl: string | null;
  /** standard price per hour */
  hourlyRate: number;
  /** price per hour from the peak start hour (null = same as hourlyRate) */
  peakRate: number | null;
  capacity: string;
  minPlayers: number;
  maxPlayers: number;
  features: string[];
  minDuration: number;
  maxDuration: number;
}

export interface Booking {
  id: string;
  bayId: BayId;
  /** YYYY-MM-DD (local) */
  date: string;
  /** 24h start hour, e.g. 14 = 2:00 PM */
  startHour: number;
  duration: number;
  guestName: string;
  subtotal: number;
  discount: number;
  total: number;
  planApplied: PlanId | null;
  /** club rental add-on ($10) */
  clubRental?: boolean;
  createdAt: string;
  /** E.164 WhatsApp number the booking belongs to */
  phone?: string;
  /** PENDING = slot held while the guest pays online */
  status?: "PENDING" | "CONFIRMED" | "CANCELLED";
  source?: "WEB" | "WHATSAPP" | "WALK_IN";
  /** cancelled < 3 hours before start (1-hour charge may apply) */
  lateCancellation?: boolean;
}

export interface Membership {
  planId: PlanId;
  billing: BillingCycle;
  memberName: string;
  activatedAt: string;
  /** one year from purchase */
  expiresAt?: string;
  phone?: string;
  email?: string;
}

export interface LessonInquiry {
  id: string;
  coachId: string;
  skillLevel: string;
  focus: string;
  date: string;
  time: string;
  name: string;
  email: string;
  createdAt: string;
  phone?: string;
}

export interface UserSession {
  name: string;
  email: string;
  /** E.164 WhatsApp number — links web and WhatsApp bookings */
  phone?: string;
}

export interface PricingBreakdown {
  hourlyRate: number;
  peakHours: number;
  /** room time only (hourly rate × hours) */
  roomSubtotal: number;
  clubRental: number;
  subtotal: number;
  discount: number;
  total: number;
}

export interface Plan {
  id: PlanId;
  name: string;
  blurb: string;
  joiningFee: number;
  term: string;
  /** dollars off per hour of simulator time, by pricing band */
  hourlyDiscount: Record<RateBand, number>;
  guestsPerMember: number;
  featured?: boolean;
  perks: string[];
}

export interface ClubTelemetry {
  id: ClubId;
  label: string;
  clubSpeed: number;
  ballSpeed: number;
  launchAngle: number;
  carry: number;
  spin: number;
  apex: number;
}
