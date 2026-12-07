"use client";

import { useState } from "react";
import { cn, currency } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi, type AdminRoom } from "@/services/adminApi";
import { Notice, PanelHeader, useLoad } from "./ui";

export default function RoomsTab({ onChange }: { onChange: () => void }) {
  const { data, error, setData } = useLoad(() => adminApi.rooms(), "rooms");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function toggle(room: AdminRoom) {
    setBusy(room.id);
    setErr(null);
    try {
      const updated = await adminApi.setRoomActive(room.id, !room.isActive);
      setData((data ?? []).map((r) => (r.id === updated.id ? updated : r)));
      onChange();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PanelHeader title="Rooms" text="Take a simulator offline for maintenance or private events. Offline rooms disappear from web and WhatsApp booking; existing bookings are kept." />
      {(error || err) && <div className="mt-5"><Notice tone="error">{error ?? err}</Notice></div>}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {(data ?? []).map((r) => (
          <div key={r.id} className={cn("rounded-2xl border p-6 transition", r.isActive ? "border-line bg-paper" : "border-dashed border-line bg-mist/60")}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="display text-2xl text-ink">{r.shortName}</p>
                <p className="mt-1 text-sm text-mute">
                  {currency(r.hourlyRate)} / hr · {r.features[0]}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={r.isActive}
                aria-label={`${r.name} ${r.isActive ? "online" : "offline"}`}
                disabled={busy === r.id}
                onClick={() => toggle(r)}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", r.isActive ? "bg-forest" : "bg-line")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", r.isActive ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
            <p className={cn("mt-6 text-[11px] font-semibold tracking-[0.2em] uppercase", r.isActive ? "text-emerald" : "text-mute")}>
              {r.isActive ? "● Online — bookable" : "○ Offline"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
