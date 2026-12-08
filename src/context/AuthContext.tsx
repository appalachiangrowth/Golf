"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as auth from "@/services/auth";
import { saveSession } from "@/services/loungeStorage";
import type { AuthUser } from "@/services/auth";

interface AuthState {
  /** true once the stored session has been read (and re-validated) */
  ready: boolean;
  user: AuthUser | null;
  isAdmin: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  register: (input: auth.RegisterInput) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Pre-fill booking forms / "My Bookings" with the signed-in guest's details (customers only — never staff/admin accounts). */
function linkGuestDetails(user: AuthUser) {
  if (user.role === "ADMIN") return;
  saveSession({
    name: `${user.firstName} ${user.lastName}`.trim(),
    email: user.email ?? "",
    ...(user.phone ? { phone: user.phone } : {}),
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(auth.getStoredAuth()?.user ?? null);
    auth.refreshMe().finally(() => {
      setUser(auth.getStoredAuth()?.user ?? null);
      setReady(true);
    });
    return auth.onAuthChange(() => setUser(auth.getStoredAuth()?.user ?? null));
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const u = await auth.login(identifier, password);
    linkGuestDetails(u);
    return u;
  }, []);

  const register = useCallback(async (input: auth.RegisterInput) => {
    const u = await auth.register(input);
    linkGuestDetails(u);
    return u;
  }, []);

  const value = useMemo<AuthState>(
    () => ({ ready, user, isAdmin: user?.role === "ADMIN", login, register, logout: auth.logout }),
    [ready, user, login, register],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
