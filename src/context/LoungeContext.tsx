"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as store from "@/services/loungeStorage";
import type { BayId, Booking, LessonInquiry, Membership, UserSession } from "@/types/lounge";

interface LoungeState {
  /** true once the first load (session + account) has finished */
  hydrated: boolean;
  /** an account refresh is in flight */
  loading: boolean;
  /** last account-load error (network / API) */
  error: string | null;
  /** upcoming confirmed bookings for the saved WhatsApp number */
  bookings: Booking[];
  membership: Membership | null;
  lessons: LessonInquiry[];
  session: UserSession | null;
  bookingOpen: boolean;
  bookingPreset: BayId | null;
  drawerOpen: boolean;
  refresh: () => void;
  openBooking: (bay?: BayId) => void;
  closeBooking: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const LoungeContext = createContext<LoungeState | null>(null);

export function LoungeProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [lessons, setLessons] = useState<LessonInquiry[]>([]);
  const [session, setSession] = useState<UserSession | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPreset, setBookingPreset] = useState<BayId | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const requestId = useRef(0);

  const sync = useCallback(async () => {
    const current = store.getSession();
    setSession(current);
    const id = ++requestId.current;
    if (!current?.phone) {
      setBookings([]);
      setMembership(null);
      setLessons([]);
      setError(null);
      setHydrated(true);
      return;
    }
    setLoading(true);
    try {
      const account = await store.fetchAccount(current.phone);
      if (id !== requestId.current) return; // a newer refresh superseded this one
      setBookings(account.bookings);
      setMembership(account.membership);
      setLessons(account.lessons);
      setError(null);
      // After a phone lookup, pre-fill forms with the name/email on file
      if ((!current.name && account.name) || (!current.email && account.email)) {
        const filled = { ...current, name: current.name || account.name || "", email: current.email || account.email || "" };
        store.saveSession(filled, false);
        setSession(filled);
      }
    } catch (err) {
      if (id !== requestId.current) return;
      setError(store.errorMessage(err));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setHydrated(true);
      }
    }
  }, []);

  useEffect(() => {
    void sync();
    const unsubscribe = store.subscribe(() => void sync());
    // Pick up bookings made on WhatsApp (or another device) when the guest returns to the tab
    const onVisible = () => document.visibilityState === "visible" && void sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  // Lock page scroll while an overlay is open
  useEffect(() => {
    const locked = bookingOpen || drawerOpen;
    document.documentElement.style.overflow = locked ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [bookingOpen, drawerOpen]);

  const value = useMemo<LoungeState>(
    () => ({
      hydrated,
      loading,
      error,
      bookings,
      membership,
      lessons,
      session,
      bookingOpen,
      bookingPreset,
      drawerOpen,
      refresh: () => void sync(),
      openBooking: (bay?: BayId) => {
        setBookingPreset(bay ?? null);
        setDrawerOpen(false);
        setBookingOpen(true);
      },
      closeBooking: () => setBookingOpen(false),
      openDrawer: () => {
        setBookingOpen(false);
        setDrawerOpen(true);
        void sync();
      },
      closeDrawer: () => setDrawerOpen(false),
    }),
    [hydrated, loading, error, bookings, membership, lessons, session, bookingOpen, bookingPreset, drawerOpen, sync],
  );

  return <LoungeContext.Provider value={value}>{children}</LoungeContext.Provider>;
}

export function useLounge(): LoungeState {
  const ctx = useContext(LoungeContext);
  if (!ctx) throw new Error("useLounge must be used inside <LoungeProvider>");
  return ctx;
}
