"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, X } from "@/components/ui/Icons";
import { currency, formatDateLong, formatHour, fromDateKey } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi, type AdminBooking, type BookingFilters } from "@/services/adminApi";
import { Badge, Notice, PanelHeader, Pill, SmallButton, Table, shiftDate, useLoad } from "./ui";

type Preset = "all" | "today" | "tomorrow" | "week" | "next7" | "custom";

/** Presets are worked out from the venue's "today", so they stay right after midnight. */
interface Dates {
  preset: Preset;
  /** used by "custom" only; either end may be empty */
  from: string;
  to: string;
}

const PRESETS: { id: Preset; label: string }[] = [
  { id: "all", label: "All Dates" },
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "week", label: "This Week" },
  { id: "next7", label: "Next 7 Days" },
  { id: "custom", label: "Custom" },
];

const STATUSES: { id: AdminBooking["status"] | ""; label: string }[] = [
  { id: "", label: "All" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "PENDING", label: "Pending Payment" },
  { id: "CANCELLED", label: "Cancelled" },
];

type Picks = Required<Pick<BookingFilters, "status" | "roomId" | "source" | "paymentStatus">>;
const NO_PICKS: Picks = { status: "", roomId: "", source: "", paymentStatus: "" };

function rangeOf({ preset, from, to }: Dates, today: string): { from: string; to: string } {
  switch (preset) {
    case "all":
      return { from: "", to: "" };
    case "today":
      return { from: today, to: today };
    case "tomorrow":
      return { from: shiftDate(today, 1), to: shiftDate(today, 1) };
    case "week": {
      // Monday to Sunday
      const monday = shiftDate(today, -((fromDateKey(today).getDay() + 6) % 7));
      return { from: monday, to: shiftDate(monday, 6) };
    }
    case "next7":
      return { from: today, to: shiftDate(today, 6) };
    default:
      return from && to && from > to ? { from: to, to: from } : { from, to };
  }
}

/** "Thu, Dec 17", with the year when it isn't this year */
function dayLabel(key: string, today: string): string {
  return key.slice(0, 4) === today.slice(0, 4) ? formatDateLong(key) : `${formatDateLong(key)}, ${Number(key.slice(0, 4))}`;
}

function rangeLabel(from: string, to: string, today: string): string {
  if (!from && !to) return "All dates";
  if (!to) return `From ${dayLabel(from, today)}`;
  if (!from) return `Until ${dayLabel(to, today)}`;
  return from === to ? dayLabel(from, today) : `${dayLabel(from, today)} – ${dayLabel(to, today)}`;
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [value: string, label: string][] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field !h-10 !py-0 !pr-2 !pl-3 text-sm lg:!w-auto">
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
}

export default function BookingsTab({ today, onChange }: { today: string; onChange: () => void }) {
  const when = useSearchParams().get("when");
  const [dates, setDatesState] = useState<Dates>({ preset: when === "today" || when === "next7" ? when : "all", from: "", to: "" });
  const [picks, setPicksState] = useState<Picks>(NO_PICKS);
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "warn"; text: string } | null>(null);

  // search once typing pauses
  useEffect(() => {
    const next = typed.trim();
    if (next === search) return;
    const t = setTimeout(() => {
      setSearch(next);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [typed, search]);

  const setDates = (d: Dates) => {
    setDatesState(d);
    setPage(1);
  };
  const setPick = (p: Partial<Picks>) => {
    setPicksState((c) => ({ ...c, ...p }));
    setPage(1);
  };

  const { from, to } = rangeOf(dates, today);
  const singleDay = !!from && from === to;
  const filters: BookingFilters = { ...picks, search, dateFrom: from, dateTo: to };
  const { data, loading, error, reload } = useLoad(() => adminApi.findBookings(filters, page), JSON.stringify([filters, page]));
  const { data: rooms } = useLoad(adminApi.rooms, "rooms");

  const rows = data?.items ?? [];
  const summary = data?.summary;
  const filtered = !!typed.trim() || dates.preset !== "all" || Object.values(picks).some(Boolean);

  function goToDay(day: string) {
    const preset = day === today ? "today" : day === shiftDate(today, 1) ? "tomorrow" : "custom";
    setDates({ preset, from: day, to: day });
  }

  function choosePreset(preset: Preset) {
    // Custom starts from the dates on screen
    setDates(preset === "custom" ? { preset, from: from || (to ? "" : today), to: to || (from ? "" : today) } : { preset, from: "", to: "" });
  }

  function clearFilters() {
    setTyped("");
    setSearch("");
    setPicksState(NO_PICKS);
    setDates({ preset: "all", from: "", to: "" });
  }

  async function cancel(code: string) {
    setBusy(code);
    try {
      const b = await adminApi.cancelBooking(code);
      setNotice({ tone: b.isLateCancellation ? "warn" : "ok", text: `${code} cancelled${b.isLateCancellation ? " — late cancellation (within 3 hours)." : "."}` });
      await reload();
      onChange();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  }

  return (
    <div>
      <PanelHeader
        title="Bookings"
        text={`${rangeLabel(from, to, today)}${summary ? ` · ${summary.total} booking${summary.total === 1 ? "" : "s"} · ${summary.confirmed} confirmed · ${currency(summary.revenue)} total` : ""}`}
      >
        {filtered && (
          <SmallButton onClick={clearFilters}>
            <X className="h-3.5 w-3.5" /> Clear filters
          </SmallButton>
        )}
      </PanelHeader>

      <div className="mt-5 space-y-3 rounded-xl border border-line bg-paper p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div role="group" aria-label="Dates" className="flex flex-wrap items-center gap-1">
            {PRESETS.map((p) => (
              <Pill key={p.id} active={dates.preset === p.id} onClick={() => choosePreset(p.id)}>
                {p.label}
              </Pill>
            ))}
          </div>
          {dates.preset !== "all" && (
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              {singleDay && <SmallButton onClick={() => goToDay(shiftDate(from, -1))}>← Prev</SmallButton>}
              <input
                type="date"
                aria-label="From date"
                value={dates.preset === "custom" ? dates.from : from}
                // while one day is showing, picking another day jumps to it
                onChange={(e) => setDates({ preset: "custom", from: e.target.value, to: singleDay && e.target.value ? e.target.value : dates.preset === "custom" ? dates.to : to })}
                className="field !h-8 !w-auto !px-2.5 !py-0 text-sm"
              />
              <span className="text-sm text-mute">to</span>
              <input
                type="date"
                aria-label="To date"
                value={dates.preset === "custom" ? dates.to : to}
                onChange={(e) => setDates({ preset: "custom", from: dates.preset === "custom" ? dates.from : from, to: e.target.value })}
                className="field !h-8 !w-auto !px-2.5 !py-0 text-sm"
              />
              {singleDay && <SmallButton onClick={() => goToDay(shiftDate(from, 1))}>Next →</SmallButton>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 lg:flex">
          <div className="relative col-span-2 lg:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mute" />
            <input
              type="search"
              aria-label="Search bookings"
              placeholder="Search name, phone or booking code"
              value={typed}
              maxLength={80}
              onChange={(e) => setTyped(e.target.value)}
              className="field !h-10 !py-0 !pr-3 !pl-9 text-sm"
            />
          </div>
          <Select
            label="Room"
            value={picks.roomId}
            onChange={(roomId) => setPick({ roomId })}
            options={[["", "All Rooms"], ...(rooms ?? []).map((r): [string, string] => [r.id, `${r.shortName}${r.isActive ? "" : " (offline)"}`])]}
          />
          <Select
            label="Source"
            value={picks.source}
            onChange={(v) => setPick({ source: v as Picks["source"] })}
            options={[["", "All Sources"], ["WEB", "Website"], ["WALK_IN", "Walk-in"], ["WHATSAPP", "WhatsApp"]]}
          />
          <div className="col-span-2 lg:col-auto">
            <Select
              label="Payment"
              value={picks.paymentStatus}
              onChange={(v) => setPick({ paymentStatus: v as Picks["paymentStatus"] })}
              options={[["", "All Payments"], ["PAID", "Paid"], ["PENDING", "Awaiting Payment"], ["MANUAL", "Manual (Zelle / bank)"], ["UNPAID", "Unpaid"]]}
            />
          </div>
        </div>

        <div role="group" aria-label="Status" className="flex flex-wrap items-center gap-1 border-t border-line pt-3">
          {STATUSES.map((s) => (
            <Pill key={s.id} active={picks.status === s.id} onClick={() => setPick({ status: s.id })}>
              {s.label}
            </Pill>
          ))}
        </div>
      </div>

      {(notice || error) && <div className="mt-5">{error ? <Notice tone="error">{error}</Notice> : <Notice tone={notice!.tone}>{notice!.text}</Notice>}</div>}

      <Table
        head={[...(singleDay ? [] : ["Date"]), "Time", "Room", "Guest", "Source", "Total", "Status", ""]}
        empty={rows.length === 0}
        loading={loading}
        emptyText={error ? "Bookings couldn't be loaded." : filtered ? "No bookings match these filters." : "No bookings yet."}
      >
        {rows.map((b) => (
          <tr key={b.id} className={b.status === "CANCELLED" ? "text-mute" : "text-ink"}>
            {!singleDay && (
              <td className="px-4 py-3.5 whitespace-nowrap">
                {dayLabel(b.bookingDate, today)}
                {b.bookingDate === today && <span className="block text-xs font-medium text-forest">Today</span>}
              </td>
            )}
            <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
              {formatHour(b.startHour)} – {formatHour(b.endHour)}
              <span className="block text-xs text-mute">{b.durationHours} hr{b.durationHours > 1 ? "s" : ""}{b.clubRental ? " · clubs" : ""}</span>
            </td>
            <td className="px-4 py-3.5 whitespace-nowrap">{b.roomName.replace("Simulator ", "")}</td>
            <td className="px-4 py-3.5">
              <span className="font-medium">{b.guestName}</span>
              <span className="block font-mono text-xs text-mute">
                {b.bookingCode}
                {b.phone ? ` · ${b.phone}` : ""}
              </span>
            </td>
            <td className="px-4 py-3.5"><Badge value={b.source} /></td>
            <td className="px-4 py-3.5 tabular-nums">
              {currency(b.totalAmount)}
              {b.discountAmount > 0 && <span className="block text-xs text-emerald">−{currency(b.discountAmount)} member</span>}
            </td>
            <td className="px-4 py-3.5">
              <div className="flex flex-wrap gap-1">
                <Badge value={b.status} />
                {b.paymentStatus === "PAID" && <Badge value={b.status === "CANCELLED" ? "REFUND" : "PAID"} />}
                {b.paymentProvider === "manual" && b.paymentStatus === "UNPAID" && b.status !== "CANCELLED" && <Badge value="MANUAL" />}
                {b.isLateCancellation && <Badge value="LATE" />}
              </div>
            </td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              {b.status !== "CANCELLED" &&
                (confirm === b.bookingCode ? (
                  <span className="inline-flex gap-1">
                    <SmallButton onClick={() => setConfirm(null)}>Keep</SmallButton>
                    <SmallButton tone="danger" disabled={busy === b.bookingCode} onClick={() => cancel(b.bookingCode)}>
                      {busy === b.bookingCode ? "Cancelling…" : "Confirm cancel"}
                    </SmallButton>
                  </span>
                ) : (
                  <SmallButton onClick={() => setConfirm(b.bookingCode)}>Cancel</SmallButton>
                ))}
            </td>
          </tr>
        ))}
      </Table>

      {data && data.pages > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mute tabular-nums">
            {(data.page - 1) * data.pageSize + 1}–{(data.page - 1) * data.pageSize + rows.length} of {data.summary.total}
          </p>
          <div className="flex items-center gap-2">
            <SmallButton disabled={loading || data.page <= 1} onClick={() => setPage(data.page - 1)}>Previous page</SmallButton>
            <SmallButton disabled={loading || data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Next page</SmallButton>
          </div>
        </div>
      )}
    </div>
  );
}
