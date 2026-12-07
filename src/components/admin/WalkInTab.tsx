"use client";

import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import { Check } from "@/components/ui/Icons";
import { CLOSE_HOUR, DURATIONS, LAST_START_HOUR, OPEN_HOUR } from "@/data/lounge";
import { cn, currency, formatDateLong, formatHour } from "@/lib/format";
import { PHONE_HINT, errorMessage, normalizePhone, request } from "@/services/loungeStorage";
import { adminApi, type AdminBooking } from "@/services/adminApi";
import { FieldGroup, FormField, Notice, PanelHeader, useLoad } from "./ui";

const HOURS = Array.from({ length: LAST_START_HOUR - OPEN_HOUR + 1 }, (_, i) => OPEN_HOUR + i);

export default function WalkInTab({ today, currentHour, onCreated }: { today: string; currentHour: number; onCreated: () => void }) {
  const rooms = useLoad(() => adminApi.rooms(), "rooms");
  const activeRooms = (rooms.data ?? []).filter((r) => r.isActive);

  const [roomId, setRoomId] = useState("");
  const [date, setDate] = useState(today);
  const [duration, setDuration] = useState(1);
  const [startHour, setStartHour] = useState<number | null>(null);
  const [clubRental, setClubRental] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState<"WALK_IN" | "WEB">("WALK_IN");
  const [booked, setBooked] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<AdminBooking | null>(null);

  useEffect(() => {
    if (!roomId && activeRooms[0]) setRoomId(activeRooms[0].id);
  }, [activeRooms, roomId]);

  const [availKey, setAvailKey] = useState(0);
  useEffect(() => {
    if (!roomId || !date) return;
    const ctrl = new AbortController();
    request<{ bookedHours: number[] }>(`/availability?roomId=${roomId}&date=${date}`, { signal: ctrl.signal })
      .then((d) => setBooked(new Set(d.bookedHours)))
      .catch((err) => !ctrl.signal.aborted && setError(errorMessage(err)));
    return () => ctrl.abort();
  }, [roomId, date, availKey]);

  // the hour in progress at the venue can still be booked for a walk-in
  const nowHour = currentHour;
  const slotState = useMemo(() => {
    const map = new Map<number, "ok" | "taken" | "past" | "close">();
    for (const h of HOURS) {
      let s: "ok" | "taken" | "past" | "close" = "ok";
      if (date === today && h < nowHour) s = "past";
      else if (h + duration > CLOSE_HOUR) s = "close";
      else for (let x = h; x < h + duration; x++) if (booked.has(x)) s = "taken";
      map.set(h, s);
    }
    return map;
  }, [booked, duration, date, today, nowHour]);

  useEffect(() => {
    if (startHour !== null && slotState.get(startHour) !== "ok") setStartHour(null);
  }, [slotState, startHour]);

  const room = activeRooms.find((r) => r.id === roomId);
  const total = room ? room.hourlyRate * duration + (clubRental ? 10 : 0) : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!room || startHour === null) return setError("Choose a room and a start time.");
    if (name.trim().length < 2) return setError("Add the guest's name.");
    const normalized = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalized) return setError(PHONE_HINT);
    setBusy(true);
    try {
      const { booking } = await adminApi.walkIn({
        roomId: room.id,
        date,
        startHour,
        durationHours: duration,
        clubRental,
        name: name.trim(),
        phone: normalized ?? undefined,
        email: email.trim() || undefined,
        source,
      });
      setCreated(booking);
      setName("");
      setPhone("");
      setEmail("");
      setStartHour(null);
      setAvailKey((k) => k + 1);
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
      setAvailKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PanelHeader title="Walk-in booking" text="Book a guest at the front desk or over the phone. Member pricing applies automatically when their number has an active membership." />

      {created && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-forest/20 bg-forest/5 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-forest text-forest">
              <Check className="h-4 w-4" />
            </span>
            <div className="text-sm">
              <p className="font-medium text-ink">
                {created.bookingCode} · {created.guestName}
              </p>
              <p className="text-body">
                {created.roomName} · {formatDateLong(created.bookingDate)} · {formatHour(created.startHour)} – {formatHour(created.endHour)} ·{" "}
                <span className="font-medium text-ink">{currency(created.totalAmount)}</span>
                {created.discountAmount > 0 && <span className="text-emerald"> (member −{currency(created.discountAmount)})</span>}
              </p>
            </div>
          </div>
          <button onClick={() => setCreated(null)} className="text-sm text-mute underline underline-offset-4 hover:text-ink">
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-7">
          <FieldGroup label="Room">
            <div className="grid gap-2 sm:grid-cols-3">
              {activeRooms.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setRoomId(r.id)}
                  className={cn("rounded-xl border px-4 py-3 text-left transition", roomId === r.id ? "border-ink bg-ivory" : "border-line hover:border-ink/40")}
                >
                  <span className="block text-sm font-medium text-ink">{r.shortName}</span>
                  <span className="block text-xs text-mute">{currency(r.hourlyRate)} / hr</span>
                </button>
              ))}
              {rooms.data && activeRooms.length === 0 && <Notice tone="warn">All rooms are offline. Turn one on in Rooms.</Notice>}
            </div>
          </FieldGroup>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Date">
              <input type="date" min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="field" />
            </FormField>
            <FieldGroup label="Duration">
              <div className="inline-flex rounded-full border border-line p-1">
                {DURATIONS.map((d) => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDuration(d)}
                    className={cn("rounded-full px-5 py-1.5 text-sm transition", duration === d ? "bg-ink text-white" : "text-body hover:text-ink")}
                  >
                    {d === 1 ? "1 hr" : `${d} hrs`}
                  </button>
                ))}
              </div>
            </FieldGroup>
          </div>

          <FieldGroup label="Start time">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {HOURS.map((h) => {
                const s = slotState.get(h);
                const disabled = s !== "ok";
                return (
                  <button
                    type="button"
                    key={h}
                    disabled={disabled}
                    onClick={() => setStartHour(h)}
                    className={cn(
                      "rounded-full border px-3 py-2 text-[13px] tabular-nums transition",
                      startHour === h && "border-ink bg-ink text-white",
                      startHour !== h && !disabled && "border-line text-ink hover:border-ink",
                      disabled && "cursor-not-allowed border-transparent bg-mist text-mute/60",
                      s === "taken" && "line-through",
                    )}
                  >
                    {formatHour(h)}
                  </button>
                );
              })}
            </div>
          </FieldGroup>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Guest name">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Mike Scott" className="field" />
            </FormField>
            <FormField label="WhatsApp number (optional)">
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 123 4567" className="field" />
            </FormField>
            <FormField label="Email (optional)">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex. Email" className="field" />
            </FormField>
            <FormField label="Booking type">
              <select value={source} onChange={(e) => setSource(e.target.value as "WALK_IN" | "WEB")} className="field">
                <option value="WALK_IN">Walk-in</option>
                <option value="WEB">Phone / staff booking</option>
              </select>
            </FormField>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3.5">
            <span className="text-sm font-medium text-ink">
              Rent clubs <span className="font-normal text-mute">· +{currency(10)}</span>
            </span>
            <input type="checkbox" checked={clubRental} onChange={(e) => setClubRental(e.target.checked)} className="h-4 w-4 accent-[#111827]" />
          </label>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-line bg-ivory p-5">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-mute uppercase">Summary</p>
            <p className="display mt-3 text-xl text-ink">{room?.name ?? "Choose a room"}</p>
            <p className="mt-1 text-sm text-body">
              {startHour === null ? "Choose a start time." : `${formatDateLong(date)} · ${formatHour(startHour)} – ${formatHour(startHour + duration)}`}
            </p>
            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm text-body">Before member discount</span>
              <span className="display text-2xl text-ink tabular-nums">{startHour === null ? "—" : currency(total)}</span>
            </div>
            <p className="mt-3 text-xs text-mute">Phone numbers with an active membership get $20/hr off (Off-Peak & Standard) and $15/hr at Peak. A WhatsApp ticket is sent when a number is given.</p>
          </div>
          {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
          <Button type="submit" variant="dark" size="lg" className="mt-4 w-full" disabled={busy || startHour === null}>
            {busy ? "Booking…" : "Create booking"}
          </Button>
        </div>
      </form>
    </div>
  );
}
