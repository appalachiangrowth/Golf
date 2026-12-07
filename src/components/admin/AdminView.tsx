"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { cn, currency, toDateKey } from "@/lib/format";
import { adminApi } from "@/services/adminApi";
import BookingsTab from "./BookingsTab";
import LessonsTab from "./LessonsTab";
import MembershipsTab from "./MembershipsTab";
import RoomsTab from "./RoomsTab";
import UsersTab from "./UsersTab";
import WalkInTab from "./WalkInTab";
import { useLoad } from "./ui";

const TABS = [
  { id: "bookings", label: "Bookings" },
  { id: "walk-in", label: "Walk-in" },
  { id: "rooms", label: "Rooms" },
  { id: "memberships", label: "Memberships" },
  { id: "lessons", label: "Lesson Inquiries" },
  { id: "users", label: "Users & Roles" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-paper px-5 py-5">
      <p className="text-[10.5px] font-semibold tracking-[0.18em] text-mute uppercase">{label}</p>
      <p className="display mt-2 text-3xl text-ink tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-mute">{sub}</p>}
    </div>
  );
}

function Dashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("bookings");
  const overview = useLoad(() => adminApi.overview(), "overview");
  const refresh = useCallback(() => void overview.reload(), [overview]);
  const o = overview.data;
  const today = o?.today ?? toDateKey(new Date());

  // remember the tab in the URL hash (#users etc.)
  useEffect(() => {
    const h = window.location.hash.slice(1) as TabId;
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  function select(id: TabId) {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  }

  return (
    <section className="py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.28em] text-gold uppercase">Admin Panel</p>
            <h1 className="display mt-3 text-5xl text-ink">
              Good day, <span className="text-forest italic">{user?.firstName}</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <button onClick={() => router.push("/")} className="text-mute underline underline-offset-4 hover:text-ink">
              View site as user
            </button>
            <button
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              className="text-mute underline underline-offset-4 hover:text-ink"
            >
              Sign out
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3 lg:grid-cols-6">
          <Stat label="Bookings today" value={o ? o.bookingsToday : "—"} />
          <Stat label="Revenue today" value={o ? currency(o.revenueToday) : "—"} />
          <Stat label="Next 7 days" value={o ? o.bookingsNext7Days : "—"} sub="confirmed bookings" />
          <Stat label="Active members" value={o ? o.activeMembers : "—"} />
          <Stat label="New lessons" value={o ? o.newLessonInquiries : "—"} sub="awaiting contact" />
          <Stat label="Rooms online" value={o ? `${o.roomsActive}/${o.roomsTotal}` : "—"} />
        </div>

        <nav className="no-scrollbar -mx-6 mt-10 flex gap-1 overflow-x-auto border-b border-line px-6 sm:mx-0 sm:px-0" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => select(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "relative shrink-0 px-4 pt-2 pb-3.5 text-[14px] font-medium whitespace-nowrap transition-colors",
                tab === t.id ? "text-forest" : "text-mute hover:text-ink",
              )}
            >
              {t.label}
              {tab === t.id && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-forest" />}
            </button>
          ))}
        </nav>

        <div className="mt-8">
          {tab === "bookings" && <BookingsTab today={today} onChange={refresh} />}
          {tab === "walk-in" && <WalkInTab today={today} currentHour={o?.currentHour ?? new Date().getHours()} onCreated={refresh} />}
          {tab === "rooms" && <RoomsTab onChange={refresh} />}
          {tab === "memberships" && <MembershipsTab onChange={refresh} />}
          {tab === "lessons" && <LessonsTab onChange={refresh} />}
          {tab === "users" && <UsersTab />}
        </div>
      </div>
    </section>
  );
}

/** /admin — staff only. Logged-out visitors and non-admins are sent to /login. */
export default function AdminView() {
  const { ready, user, isAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && (!user || !isAdmin)) router.replace("/login?next=/admin");
  }, [ready, user, isAdmin, router]);

  if (!ready || !user || !isAdmin) {
    return <div className="grid min-h-[60vh] place-items-center text-sm text-mute">Checking access…</div>;
  }
  return <Dashboard />;
}
