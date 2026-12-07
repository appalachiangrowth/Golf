/**
 * Account sign-in (JWT). The token is kept in localStorage and sent as a
 * Bearer header to the Salem Golf Zone API. Roles: USER (customer) or ADMIN (staff).
 */
import { ApiError, request } from "@/services/loungeStorage";

export type Role = "USER" | "ADMIN";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  role: Role;
}

interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

const KEY = "igl.auth.v1";
const EVENT = "igl:auth-change";

export function getStoredAuth(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function store(session: AuthSession | null) {
  try {
    if (session) window.localStorage.setItem(KEY, JSON.stringify(session));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage disabled */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onAuthChange(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getToken(): string | null {
  return getStoredAuth()?.accessToken ?? null;
}

export async function login(identifier: string, password: string): Promise<AuthUser> {
  const session = await request<AuthSession>("/auth/login", { method: "POST", json: { identifier, password } });
  store(session);
  return session.user;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  username?: string;
  phone?: string;
  password: string;
}

export async function register(input: RegisterInput): Promise<AuthUser> {
  const session = await request<AuthSession>("/auth/register", {
    method: "POST",
    json: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      ...(input.username ? { username: input.username } : {}),
      ...(input.phone ? { phone: input.phone } : {}),
      password: input.password,
    },
  });
  store(session);
  return session.user;
}

export function logout(): void {
  store(null);
}

/** Re-validates the stored token and refreshes the role from the server. */
export async function refreshMe(): Promise<AuthUser | null> {
  const current = getStoredAuth();
  if (!current) return null;
  try {
    const { user } = await request<{ user: AuthUser }>("/auth/me", {
      headers: { Authorization: `Bearer ${current.accessToken}` },
    });
    if (JSON.stringify(user) !== JSON.stringify(current.user)) store({ ...current, user });
    return user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      store(null);
      return null;
    }
    return current.user; // offline — keep the cached profile
  }
}

/** Authenticated request; signs out locally if the token was rejected. */
export async function authRequest<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const token = getToken();
  try {
    return await request<T>(path, { ...init, headers: { ...(init.headers ?? {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) store(null);
    throw err;
  }
}
