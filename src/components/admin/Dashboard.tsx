"use client";

import Link from "next/link";
import { ArrowRight, Calendar, ClipboardCheck, Crown, Flag, Sparkle } from "@/components/ui/Icons";
import { useAuth } from "@/context/AuthContext";
import { cn, currency, formatDateLong, formatHour } from "@/lib/format";
import { adminApi } from "@/services/adminApi";
import { useAdmin } from "./AdminShell";
import { Badge, useLoad } from "./ui";

function Stat({ label, value, sub, href }: { label: string; value: string | number; sub?: string; href?: string }) {
  const inner = (
    <>
      <p className="text-[11px] font-semibold tracking-[0.14em] text-mute uppercase">{label}</p>
      <p className="display mt-3 text-[34px] leading-none text-ink tabular-nums">{value}</p>
      {sub && <p className="mt-2 text-[12px] text-mute">{sub}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-line bg-white p-5 transition hover:border-forest/30 hover:shadow-[0_12px_30px_-18px_rgb(10_94_15/0.35)]">
      {inner}
    </Link>
  ) : (
    <div className="rounded-2xl border border-line bg-white p-5">{inner}</div>
  );
}

const QUICK = [
  { href: "/admin/walk-in", label: "New walk-in booking", Icon: ClipboardCheck },
  { href: "/admin/rooms", label: "Rooms & pricing", Icon: Flag },
  { href: "/admin/content/hero", label: "Edit home hero", Icon: Sparkle },
  { href: "/admin/memberships", label: "Memberships", Icon: Crown },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { overview: o, today } = useAdmin();
  const bookings = useLoad(() => adminApi.bookings(today, "CONFIRMED"), `dash-${today}`);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-forest uppercase">{formatDateLong(today)}</p>
          <h2 className="display mt-2 text-[40px] leading-tight text-ink">
            {greeting}, <span className="text-forest">{user?.firstName}</span>
          </h2>
        </div>
        <Link href="/admin/walk-in" className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-soft">
          New booking <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Bookings today" value={o ? o.bookingsToday : "—"} href="/admin/bookings/?when=today" />
        <Stat label="Revenue today" value={o ? currency(o.revenueToday) : "—"} />
        <Stat label="Next 7 days" value={o ? o.bookingsNext7Days : "—"} sub="confirmed bookings" href="/admin/bookings/?when=next7" />
        <Stat label="Active members" value={o ? o.activeMembers : "—"} href="/admin/memberships" />
        <Stat label="New lessons" value={o ? o.newLessonInquiries : "—"} sub="awaiting contact" href="/admin/lessons" />
        <Stat label="Rooms online" value={o ? `${o.roomsActive}/${o.roomsTotal}` : "—"} href="/admin/rooms" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <Calendar className="h-4.5 w-4.5 text-forest" /> Today&apos;s schedule
            </h3>
            <Link href="/admin/bookings" className="text-[13px] font-medium text-forest hover:underline">
              All bookings
            </Link>
          </div>
          {bookings.loading && !bookings.data ? (
            <p className="px-6 py-10 text-center text-sm text-mute">Loading…</p>
          ) : (bookings.data ?? []).length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-mute">No bookings today yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {(bookings.data ?? []).map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-4 px-6 py-3.5">
                  <span className="w-36 text-sm font-medium text-ink tabular-nums">
                    {formatHour(b.startHour)} – {formatHour(b.endHour)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{b.guestName}</span>
                    <span className="block text-xs text-mute">
                      {b.roomName} · <span className="font-mono">{b.bookingCode}</span>
                    </span>
                  </span>
                  <Badge value={b.source} />
                  <span className="w-16 text-right text-sm font-medium tabular-nums text-ink">{currency(b.totalAmount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-6">
          <h3 className="text-[15px] font-semibold text-ink">Quick actions</h3>
          <ul className="mt-4 space-y-2">
            {QUICK.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className={cn("group flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm text-ink transition hover:border-forest/30 hover:bg-[#F8FAFC]")}>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest/[0.07] text-forest">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1">{label}</span>
                  <ArrowRight className="h-4 w-4 text-mute transition group-hover:translate-x-0.5 group-hover:text-forest" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
