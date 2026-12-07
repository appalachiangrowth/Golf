/** Admin Panel API client — every call carries the signed-in admin's token. */
import { authRequest, type Role } from "@/services/auth";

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
  status: "CONFIRMED" | "CANCELLED";
  source: "WEB" | "WHATSAPP" | "WALK_IN";
  isLateCancellation: boolean;
  guestName: string;
  phone: string | null;
  createdAt: string;
}

export interface AdminRoom {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  hourlyRate: number;
  minPlayers: number;
  maxPlayers: number;
  features: string[];
  isActive: boolean;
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

const qs = (params: Record<string, string | undefined>) => {
  const p = Object.entries(params).filter(([, v]) => v);
  return p.length ? `?${p.map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join("&")}` : "";
};

export const adminApi = {
  overview: () => authRequest<AdminOverview>("/admin/overview"),

  bookings: (date: string, status?: string) => authRequest<AdminBooking[]>(`/admin/bookings${qs({ date, status })}`),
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
