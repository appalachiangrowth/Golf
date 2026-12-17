"use client";

import { useState } from "react";
import { currency, formatDateLong, formatHour } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi } from "@/services/adminApi";
import { Badge, Notice, PanelHeader, Pill, SmallButton, Table, shiftDate, useLoad } from "./ui";

export default function BookingsTab({ today, onChange }: { today: string; onChange: () => void }) {
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState<"" | "CONFIRMED" | "CANCELLED">("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "warn"; text: string } | null>(null);
  const { data, loading, error, reload } = useLoad(() => adminApi.bookings(date, status || undefined), `${date}|${status}`);

  const rows = data ?? [];
  const confirmed = rows.filter((b) => b.status === "CONFIRMED");
  const revenue = confirmed.reduce((s, b) => s + b.totalAmount, 0);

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
      <PanelHeader title="Bookings" text={`${formatDateLong(date)} · ${confirmed.length} confirmed · ${currency(revenue)}`}>
        <SmallButton onClick={() => setDate(shiftDate(date, -1))}>← Prev</SmallButton>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="field !h-8 !w-auto !py-0 text-sm" aria-label="Date" />
        <SmallButton onClick={() => setDate(shiftDate(date, 1))}>Next →</SmallButton>
        {date !== today && <SmallButton onClick={() => setDate(today)}>Today</SmallButton>}
      </PanelHeader>

      <div className="mt-5 flex flex-wrap items-center gap-1">
        <Pill active={status === ""} onClick={() => setStatus("")}>All</Pill>
        <Pill active={status === "CONFIRMED"} onClick={() => setStatus("CONFIRMED")}>Confirmed</Pill>
        <Pill active={status === "CANCELLED"} onClick={() => setStatus("CANCELLED")}>Cancelled</Pill>
      </div>

      {(notice || error) && <div className="mt-5">{error ? <Notice tone="error">{error}</Notice> : <Notice tone={notice!.tone}>{notice!.text}</Notice>}</div>}

      <Table head={["Time", "Room", "Guest", "Source", "Total", "Status", ""]} empty={rows.length === 0} loading={loading}>
        {rows.map((b) => (
          <tr key={b.id} className={b.status === "CANCELLED" ? "text-mute" : "text-ink"}>
            <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
              {formatHour(b.startHour)} – {formatHour(b.endHour)}
              <span className="block text-xs text-mute">{b.durationHours} hr{b.durationHours > 1 ? "s" : ""}{b.clubRental ? " · clubs" : ""}</span>
            </td>
            <td className="px-4 py-3.5">{b.roomName.replace("Simulator ", "")}</td>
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
    </div>
  );
}
