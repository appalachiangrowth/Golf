/**
 * loungeStorage — the single data-access layer for the app.
 *
 * Bookings, memberships and lesson requests live in PostgreSQL behind the
 * Lucky Shot NestJS API (NEXT_PUBLIC_API_URL). The guest's WhatsApp number is
 * the identity that links website and WhatsApp bookings.
 *
 * Only two things stay in localStorage: the guest's own details (so forms are
 * pre-filled and "My Bookings" knows which number to load) and the mini-game
 * best score.
 */
import { BAYS, CLOSE_HOUR, CLUB_RENTAL_FEE, PEAK_START_HOUR, PLANS, STANDARD_START_HOUR } from "@/data/lounge";
import type {
  BayId,
  Booking,
  LessonInquiry,
  Membership,
  PricingBreakdown,
  RateBand,
  UserSession,
} from "@/types/lounge";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");

/** wa.me deep link that opens the WhatsApp booking assistant. */
export function whatsappBookingUrl(text = "Book"): string | null {
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null;
}

const KEYS = {
  session: "igl.session.v1",
  bestShot: "igl.closestToPin.best.v1",
} as const;

const CHANGE_EVENT = "igl:storage-change";

const isBrowser = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined";

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T | null, notify = true): void {
  if (!isBrowser()) return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or disabled — fail silently */
  }
  if (notify) notifyChange();
}

/** Tell every subscriber (this tab) that data changed and should be re-fetched. */
export function notifyChange(): void {
  if (isBrowser()) window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

/** Subscribe to any data change (this tab or other tabs). Returns an unsubscribe fn. */
export function subscribe(listener: () => void): () => void {
  if (!isBrowser()) return () => undefined;
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith("igl.")) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: { Accept: "application/json", ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("We couldn't reach the booking service. Please check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = (data as { message?: string | string[] } | null)?.message;
    const message = Array.isArray(raw) ? raw[0] : raw || "Something went wrong. Please try again.";
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

/* ------------------------------------------------------------------ */
/* Phone numbers                                                       */
/* ------------------------------------------------------------------ */

/** Normalises "+1 (555) 123-4567" / "0015551234567" → "+15551234567"; null if invalid. */
export function normalizePhone(input: string): string | null {
  let raw = (input || "").trim();
  if (!raw) return null;
  if (raw.startsWith("00")) raw = `+${raw.slice(2)}`;
  const e164 = `+${raw.replace(/\D/g, "")}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

export const PHONE_HINT = "Include your country code, e.g. +1 555 123 4567";

/* ------------------------------------------------------------------ */
/* API ↔ app mapping                                                   */
/* ------------------------------------------------------------------ */

/** API room slug (room-1) ↔ website bay id (bay-1) */
const toBayId = (slug: string) => slug.replace(/^room-/, "bay-") as BayId;
const toRoomRef = (bayId: BayId) => bayId.replace(/^bay-/, "room-");

interface ApiBooking {
  bookingCode: string;
  roomSlug: string;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  clubRental: boolean;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  membershipApplied: boolean;
  status: "CONFIRMED" | "CANCELLED";
  source: "WEB" | "WHATSAPP";
  isLateCancellation: boolean;
  guestName: string;
  phone: string;
  createdAt: string;
}

interface ApiMembership {
  planName: string;
  startsAt: string;
  expiresAt: string;
  memberName?: string;
  phone?: string;
  email?: string | null;
}

interface ApiLesson {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  packageId: string | null;
  packageTitle: string;
  preferredDate: string | null;
  preferredTime: string | null;
  skillLevel: string | null;
  createdAt: string;
}

function mapBooking(b: ApiBooking): Booking {
  return {
    id: b.bookingCode,
    bayId: toBayId(b.roomSlug),
    date: b.bookingDate,
    startHour: b.startHour,
    duration: b.durationHours,
    guestName: b.guestName,
    subtotal: b.subtotal,
    discount: b.discountAmount,
    total: b.totalAmount,
    planApplied: b.membershipApplied ? "member" : null,
    clubRental: b.clubRental,
    createdAt: b.createdAt,
    phone: b.phone,
    status: b.status,
    source: b.source,
    lateCancellation: b.isLateCancellation,
  };
}

function mapMembership(m: ApiMembership, fallbackName = ""): Membership {
  return {
    planId: "member",
    billing: "annual",
    memberName: m.memberName || fallbackName,
    activatedAt: m.startsAt,
    expiresAt: m.expiresAt,
    phone: m.phone,
    email: m.email ?? undefined,
  };
}

function mapLesson(l: ApiLesson): LessonInquiry {
  return {
    id: l.id,
    coachId: "pga-pro",
    skillLevel: l.skillLevel ?? "",
    focus: l.packageId ?? l.packageTitle,
    date: l.preferredDate ?? l.createdAt.slice(0, 10),
    time: l.preferredTime ?? "",
    name: `${l.firstName} ${l.lastName}`.trim(),
    email: l.email,
    createdAt: l.createdAt,
    phone: l.phone ?? undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Account (everything linked to one WhatsApp number)                  */
/* ------------------------------------------------------------------ */

export interface Account {
  bookings: Booking[];
  pastBookings: Booking[];
  membership: Membership | null;
  lessons: LessonInquiry[];
  name: string | null;
  email: string | null;
}

export async function fetchAccount(phone: string): Promise<Account> {
  const data = await request<{
    user: { name: string; email: string | null } | null;
    membership: ApiMembership | null;
    upcoming: ApiBooking[];
    past: ApiBooking[];
    lessons: ApiLesson[];
  }>(`/bookings/by-phone?phone=${encodeURIComponent(phone)}`);
  const name = data.user?.name ?? null;
  return {
    bookings: data.upcoming.map(mapBooking),
    pastBookings: data.past.map(mapBooking),
    membership: data.membership ? mapMembership(data.membership, name ?? "") : null,
    lessons: data.lessons.map(mapLesson),
    name,
    email: data.user?.email ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Availability & pricing                                              */
/* ------------------------------------------------------------------ */

/** Hours (24h) already taken for a bay on a date — live from the database. */
export async function fetchBookedHours(bayId: BayId, date: string, signal?: AbortSignal): Promise<Set<number>> {
  const data = await request<{ bookedHours: number[] }>(
    `/availability?roomId=${encodeURIComponent(toRoomRef(bayId))}&date=${encodeURIComponent(date)}`,
    { signal },
  );
  return new Set(data.bookedHours);
}

export type SlotStatus = "available" | "booked" | "conflict" | "closing" | "past";

export function getSlotStatus(bayId: BayId, date: string, startHour: number, duration: number, booked: Set<number>): SlotStatus {
  if (booked.has(startHour)) return "booked";
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (date === today && startHour <= now.getHours()) return "past";
  if (startHour + duration > CLOSE_HOUR) return "closing";
  for (let h = startHour; h < startHour + duration; h++) {
    if (booked.has(h)) return "conflict";
  }
  return "available";
}

/** Pricing band for a given start hour (drives the member hourly discount). */
export function getRateBand(hour: number): RateBand {
  if (hour >= PEAK_START_HOUR) return "peak";
  if (hour >= STANDARD_START_HOUR) return "standard";
  return "offPeak";
}

/**
 * Instant price preview (the API re-calculates the authoritative price).
 * Room price = hourly rate × hours (+ $10 club rental if chosen).
 * Members get a flat dollar discount per hour by band:
 * Off Peak $20 · Standard $20 · Peak $15 (never more than the hourly rate).
 */
export function calculatePrice(
  bayId: BayId,
  startHour: number,
  duration: number,
  membership: Membership | null = null,
  clubRental = false,
): PricingBreakdown {
  const bay = BAYS.find((b) => b.id === bayId) ?? BAYS[0];
  const plan = membership ? PLANS.find((p) => p.id === membership.planId) : undefined;
  let peakHours = 0;
  let discount = 0;
  for (let h = startHour; h < startHour + duration; h++) {
    const band = getRateBand(h);
    if (band === "peak") peakHours++;
    if (plan) discount += Math.min(plan.hourlyDiscount[band], bay.hourlyRate);
  }
  const roomSubtotal = bay.hourlyRate * duration;
  const rental = clubRental ? CLUB_RENTAL_FEE : 0;
  const subtotal = roomSubtotal + rental;
  return {
    hourlyRate: bay.hourlyRate,
    peakHours,
    roomSubtotal,
    clubRental: rental,
    subtotal,
    discount,
    total: subtotal - discount,
  };
}

/** Server-side quote — applies member pricing if `phone` has an active membership. */
export async function fetchQuote(
  input: { bayId: BayId; startHour: number; duration: number; clubRental: boolean; phone?: string },
  signal?: AbortSignal,
): Promise<PricingBreakdown & { isMember: boolean }> {
  const q = await request<{
    isMember: boolean;
    hourlyRate: number;
    peakHours: number;
    roomSubtotal: number;
    clubRental: number;
    subtotal: number;
    discountAmount: number;
    totalAmount: number;
  }>("/bookings/quote", {
    method: "POST",
    json: {
      roomId: toRoomRef(input.bayId),
      startHour: input.startHour,
      durationHours: input.duration,
      clubRental: input.clubRental,
      ...(input.phone ? { phone: input.phone } : {}),
    },
    signal,
  });
  return {
    isMember: q.isMember,
    hourlyRate: q.hourlyRate,
    peakHours: q.peakHours,
    roomSubtotal: q.roomSubtotal,
    clubRental: q.clubRental,
    subtotal: q.subtotal,
    discount: q.discountAmount,
    total: q.totalAmount,
  };
}

/* ------------------------------------------------------------------ */
/* Bookings                                                            */
/* ------------------------------------------------------------------ */

export interface CreateBookingInput {
  bayId: BayId;
  date: string;
  startHour: number;
  duration: number;
  guestName: string;
  phone: string;
  email?: string;
  clubRental?: boolean;
}

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: string; conflict: boolean };

export async function createBooking(input: CreateBookingInput): Promise<CreateBookingResult> {
  try {
    const data = await request<{ booking: ApiBooking }>("/bookings", {
      method: "POST",
      json: {
        roomId: toRoomRef(input.bayId),
        date: input.date,
        startHour: input.startHour,
        durationHours: input.duration,
        clubRental: !!input.clubRental,
        phone: input.phone,
        ...(input.guestName.trim() ? { name: input.guestName.trim() } : {}),
        ...(input.email?.trim() ? { email: input.email.trim() } : {}),
      },
    });
    notifyChange();
    return { ok: true, booking: mapBooking(data.booking) };
  } catch (err) {
    const conflict = err instanceof ApiError && err.status === 409;
    return {
      ok: false,
      conflict,
      reason: conflict ? "That time was just taken. Please pick another slot." : errorMessage(err),
    };
  }
}

/** Cancels a booking (the phone must be the one it was booked with). */
export async function cancelBooking(id: string, phone: string): Promise<{ late: boolean; message: string }> {
  const data = await request<{ lateCancellation: boolean; message: string }>(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "PATCH",
    json: { phone },
  });
  notifyChange();
  return { late: data.lateCancellation, message: data.message };
}

/* ------------------------------------------------------------------ */
/* Membership                                                          */
/* ------------------------------------------------------------------ */

export async function activateMembership(input: { phone: string; email: string; memberName: string }): Promise<{
  membership: Membership;
  alreadyActive: boolean;
}> {
  const data = await request<{ membership: ApiMembership; alreadyActive: boolean }>("/memberships/activate", {
    method: "POST",
    json: { phone: input.phone, email: input.email, name: input.memberName },
  });
  notifyChange();
  return { membership: mapMembership(data.membership, input.memberName), alreadyActive: data.alreadyActive };
}

export async function cancelMembership(phone: string): Promise<void> {
  await request("/memberships/cancel", { method: "PATCH", json: { phone } });
  notifyChange();
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export interface LessonInquiryInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  packageId: string;
  packageTitle: string;
  date: string;
  time: string;
  skillLevel: string;
}

export async function createLessonInquiry(input: LessonInquiryInput): Promise<LessonInquiry> {
  const data = await request<ApiLesson>("/lessons/inquire", {
    method: "POST",
    json: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      ...(input.phone ? { phone: input.phone } : {}),
      packageId: input.packageId,
      packageTitle: input.packageTitle,
      preferredDate: input.date,
      preferredTime: input.time,
      skillLevel: input.skillLevel,
    },
  });
  notifyChange();
  return mapLesson(data);
}

export async function cancelLessonInquiry(id: string, owner: { phone?: string; email?: string }): Promise<void> {
  await request(`/lessons/${encodeURIComponent(id)}/cancel`, { method: "PATCH", json: owner });
  notifyChange();
}

/* ------------------------------------------------------------------ */
/* Session (this device)                                               */
/* ------------------------------------------------------------------ */

export function getSession(): UserSession | null {
  return read<UserSession | null>(KEYS.session, null);
}

/** Merges into the saved guest details (name / email / WhatsApp number). */
export function saveSession(session: Partial<UserSession>, notify = true): void {
  const prev = getSession();
  const next: UserSession = {
    name: session.name ?? prev?.name ?? "",
    email: session.email ?? prev?.email ?? "",
    phone: session.phone ?? prev?.phone,
  };
  write(KEYS.session, next, notify);
}

/** Forget the WhatsApp number on this device ("Not you?"). */
export function clearSessionPhone(): void {
  const prev = getSession();
  write(KEYS.session, prev ? { ...prev, phone: undefined } : null);
}

/* ------------------------------------------------------------------ */
/* Games                                                               */
/* ------------------------------------------------------------------ */

export function getBestShot(): number | null {
  return read<number | null>(KEYS.bestShot, null);
}

export function saveBestShot(feet: number): void {
  write(KEYS.bestShot, feet, false);
}
