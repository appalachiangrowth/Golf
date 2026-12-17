/** Admin Panel API client — every call carries the signed-in admin's token. */
import { authRequest, type Role } from "@/services/auth";
import type { ContentKey, SiteContentData } from "@/data/siteDefaults";

export interface AdminOverview {
  today: string;
  currentHour: number;
  bookingsToday: number;
  revenueToday: number;
  bookingsNext7Days: number;
  activeMembers: number;
  newLessonInquiries: number;
  accounts: number;
  roomsActive: number;
  roomsTotal: number;
}

export interface AdminBooking {
  id: string;
  bookingCode: string;
  roomId: string;
  roomSlug: string;
  roomName: string;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  endHour: number;
  clubRental: boolean;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  membershipApplied: boolean;
  status: "PENDING" | "CONFIRMED" | "CANCELLED";
  /** missing on API versions without online payments */
  paymentStatus?: "UNPAID" | "PENDING" | "PAID";
  paymentProvider?: PaymentProviderId | null;
  source: "WEB" | "WHATSAPP" | "WALK_IN";
  isLateCancellation: boolean;
  guestName: string;
  phone: string | null;
  createdAt: string;
}

export interface BookingFilters {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: AdminBooking["status"] | "";
  roomId?: string;
  source?: AdminBooking["source"] | "";
  paymentStatus?: "PAID" | "PENDING" | "MANUAL" | "UNPAID" | "";
}

export interface BookingPage {
  items: AdminBooking[];
  page: number;
  pageSize: number;
  pages: number;
  /** every match, not just this page; revenue counts confirmed bookings only */
  summary: { total: number; confirmed: number; revenue: number };
}

export interface AdminRoom {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  imageUrl: string | null;
  hourlyRate: number;
  peakRate: number | null;
  minPlayers: number;
  maxPlayers: number;
  capacity: string;
  features: string[];
  minDurationHours: number;
  maxDurationHours: number;
  isActive: boolean;
  sortOrder: number;
  confirmedBookings?: number;
}

export type RoomInput = Partial<Omit<AdminRoom, "id" | "shortName" | "capacity" | "confirmedBookings">>;

export interface AdminSystem {
  whatsapp: {
    configured: boolean;
    phoneNumberId: string | null;
    apiVersion: string;
    verifyTokenSet: boolean;
    signatureCheck: boolean;
    webhookPath: string;
    templates: Record<string, string | null>;
  };
  timeZone: string;
  maxAdvanceDays: number;
  frontendUrl: string;
}

export interface AdminMembership {
  id: string;
  planName: string;
  pricePaid: number;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  startsAt: string;
  expiresAt: string;
  createdAt: string;
  memberName: string;
  phone: string | null;
  email: string | null;
}

export type LessonStatus = "NEW" | "CONTACTED" | "CANCELLED";

export interface AdminLesson {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  packageTitle: string;
  preferredDate: string | null;
  preferredTime: string | null;
  skillLevel: string | null;
  notes: string | null;
  status: LessonStatus;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  role: Role;
  hasAccount: boolean;
  bookingCount: number;
  memberUntil: string | null;
  createdAt: string;
}

export type PaymentProviderId = "stripe" | "square" | "paypal" | "manual";
export type PaymentMode = "test" | "live";

/** Flags and masked previews only: the API never returns a saved secret. */
export interface PaymentProviderView {
  provider: PaymentProviderId;
  mode: PaymentMode;
  isEnabled: boolean;
  currency: string;
  publishableKey: string | null;
  hasSecretKey: boolean;
  secretKeyPreview: string | null;
  hasWebhookSecret: boolean;
  webhookSecretPreview: string | null;
  extra: Record<string, { isSet: boolean; value: string | null } | undefined>;
  credentialsReadable: boolean;
  lastVerifiedAt: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface PaymentSettingsView {
  encryptionReady: boolean;
  webhookUrls: Record<"stripe" | "square" | "paypal", string>;
  activeProvider: PaymentProviderId | null;
  providers: PaymentProviderView[];
}

/** Blank secrets keep the saved value. */
export interface PaymentSettingsInput {
  provider: PaymentProviderId;
  mode: PaymentMode;
  currency: string;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  extra: Record<string, string>;
}

const qs = (params: Record<string, string | undefined>) => {
  const p = Object.entries(params).filter(([, v]) => v);
  return p.length ? `?${p.map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&")}` : "";
};

export const adminApi = {
  overview: () => authRequest<AdminOverview>("/admin/overview"),

  bookings: (date: string, status?: string) => authRequest<AdminBooking[]>(`/admin/bookings${qs({ date, status })}`),
  findBookings: ({ dateFrom, dateTo, ...rest }: BookingFilters, page: number) => {
    const dates = dateFrom && dateFrom === dateTo ? { date: dateFrom } : { dateFrom, dateTo };
    return authRequest<BookingPage>(`/admin/bookings${qs({ ...rest, ...dates, page: String(page) })}`);
  },
  cancelBooking: (code: string) => authRequest<AdminBooking>(`/admin/bookings/${encodeURIComponent(code)}/cancel`, { method: "PATCH" }),
  walkIn: (input: {
    roomId: string;
    date: string;
    startHour: number;
    durationHours: number;
    clubRental: boolean;
    name: string;
    phone?: string;
    email?: string;
    source: "WALK_IN" | "WEB";
  }) => authRequest<{ booking: AdminBooking }>("/admin/bookings", { method: "POST", json: input }),

  rooms: () => authRequest<AdminRoom[]>("/admin/rooms"),
  setRoomActive: (id: string, isActive: boolean) => authRequest<AdminRoom>(`/admin/rooms/${id}`, { method: "PATCH", json: { isActive } }),
  createRoom: (input: RoomInput) => authRequest<AdminRoom>("/admin/rooms", { method: "POST", json: input }),
  updateRoom: (id: string, input: RoomInput) => authRequest<AdminRoom>(`/admin/rooms/${id}`, { method: "PATCH", json: input }),

  content: () =>
    authRequest<{ content: SiteContentData; defaults: SiteContentData; updatedAt: Partial<Record<ContentKey, string>> }>("/admin/content"),
  saveContent: <K extends ContentKey>(key: K, data: SiteContentData[K]) =>
    authRequest<{ key: K; data: SiteContentData[K]; updatedAt: string }>(`/admin/content/${key}`, { method: "PUT", json: data }),
  resetContent: <K extends ContentKey>(key: K) =>
    authRequest<{ key: K; data: SiteContentData[K] }>(`/admin/content/${key}/reset`, { method: "POST" }),

  upload: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return authRequest<{ url: string; type: "image" | "video"; size: number }>("/admin/uploads", { method: "POST", body });
  },

  system: () => authRequest<AdminSystem>("/admin/system"),
  testWhatsapp: (phone: string) => authRequest<{ sent: boolean }>("/admin/whatsapp/test", { method: "POST", json: { phone } }),
  runReminders: () => authRequest<{ sent: number }>("/admin/reminders/run", { method: "POST" }),

  paymentSettings: () => authRequest<PaymentSettingsView>("/admin/payment-settings"),
  savePayments: (input: PaymentSettingsInput) =>
    authRequest<PaymentSettingsView & { check: { ok: boolean; message: string } | null }>("/admin/payment-settings", { method: "PUT", json: input }),
  testPayments: (input: PaymentSettingsInput) => authRequest<{ ok: boolean; message: string }>("/admin/payment-settings/test", { method: "POST", json: input }),
  enablePayments: (provider: PaymentProviderId, isEnabled: boolean) =>
    authRequest<PaymentSettingsView>("/admin/payment-settings/enabled", { method: "PATCH", json: { provider, isEnabled } }),

  memberships: (status?: string) => authRequest<AdminMembership[]>(`/admin/memberships${qs({ membershipStatus: status })}`),
  activateMembership: (input: { name: string; phone: string; email: string }) =>
    authRequest<{ membership: AdminMembership; alreadyActive: boolean }>("/admin/memberships", { method: "POST", json: input }),
  cancelMembership: (id: string) => authRequest<AdminMembership>(`/admin/memberships/${id}/cancel`, { method: "PATCH" }),

  lessons: (status?: string) => authRequest<AdminLesson[]>(`/admin/lessons${qs({ lessonStatus: status })}`),
  setLessonStatus: (id: string, status: LessonStatus) => authRequest<AdminLesson>(`/admin/lessons/${id}/status`, { method: "PATCH", json: { status } }),

  users: (q?: string, role?: string) => authRequest<AdminUser[]>(`/admin/users${qs({ q, role })}`),
  createUser: (input: {
    firstName: string;
    lastName?: string;
    username?: string;
    email?: string;
    phone?: string;
    password: string;
    role: Role;
  }) => authRequest<AdminUser>("/admin/users", { method: "POST", json: input }),
  updateUser: (id: string, input: { role?: Role; password?: string }) =>
    authRequest<AdminUser>(`/admin/users/${id}/role`, { method: "PATCH", json: input }),
};
