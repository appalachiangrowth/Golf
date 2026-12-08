"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import { Plus, Users } from "@/components/ui/Icons";
import { cn, currency } from "@/lib/format";
import { mediaUrl } from "@/services/content";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi, type AdminRoom, type RoomInput } from "@/services/adminApi";
import { useAdmin } from "./AdminShell";
import { Card, HourSelect, Loading, MediaField, NumberInput, PageIntro, SaveBar, StringList, TextArea, TextInput, Toggle, useContentSections, Field } from "./fields";
import { useLoad } from "./ui";

type Draft = Required<Omit<RoomInput, "slug" | "sortOrder" | "isActive">> & { slug: string; isActive: boolean };

const BLANK: Draft = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  hourlyRate: 50,
  peakRate: null,
  minPlayers: 1,
  maxPlayers: 4,
  features: ["18 Hole Game"],
  minDurationHours: 1,
  maxDurationHours: 3,
  isActive: true,
};

function RoomForm({ room, onClose, onSaved }: { room: AdminRoom | "new" | null; onClose: () => void; onSaved: (r: AdminRoom, created: boolean) => void }) {
  const [d, setD] = useState<Draft>(BLANK);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = room === "new";

  useEffect(() => {
    if (!room) return;
    setError(null);
    setD(
      room === "new"
        ? BLANK
        : {
            name: room.name,
            slug: room.slug,
            description: room.description,
            imageUrl: room.imageUrl ?? "",
            hourlyRate: room.hourlyRate,
            peakRate: room.peakRate,
            minPlayers: room.minPlayers,
            maxPlayers: room.maxPlayers,
            features: room.features,
            minDurationHours: room.minDurationHours,
            maxDurationHours: room.maxDurationHours,
            isActive: room.isActive,
          },
    );
  }, [room]);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (d.name.trim().length < 2) return setError("Room name is required.");
    if (d.hourlyRate === null || d.hourlyRate < 0) return setError("Standard hourly rate is required.");
    if (d.maxPlayers < d.minPlayers) return setError("Max players must be at least the min players.");
    if (d.maxDurationHours < d.minDurationHours) return setError("Maximum booking length must be at least the minimum.");
    setBusy(true);
    setError(null);
    const payload: RoomInput = {
      name: d.name.trim(),
      description: d.description.trim(),
      imageUrl: d.imageUrl?.trim() || null,
      hourlyRate: d.hourlyRate,
      peakRate: d.peakRate,
      minPlayers: d.minPlayers,
      maxPlayers: d.maxPlayers,
      features: d.features.map((f) => f.trim()).filter(Boolean),
      minDurationHours: d.minDurationHours,
      maxDurationHours: d.maxDurationHours,
      isActive: d.isActive,
      ...(isNew && d.slug.trim() ? { slug: d.slug.trim() } : {}),
    };
    try {
      const saved = isNew ? await adminApi.createRoom(payload) : await adminApi.updateRoom((room as AdminRoom).id, payload);
      onSaved(saved, isNew);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!room} onClose={onClose} title={isNew ? "Add simulator room" : `Edit ${d.name || "room"}`} className="sm:max-w-3xl">
      <form onSubmit={save} className="space-y-6" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Room name" value={d.name} onChange={(v) => set({ name: v })} max={60} placeholder="Simulator Room #4" />
          {isNew ? (
            <TextInput
              label="URL slug (optional)"
              value={d.slug}
              onChange={(v) => set({ slug: v.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
              max={40}
              placeholder="room-4"
              hint="Generated from the name if empty"
            />
          ) : (
            <Field label="URL slug" hint="Fixed after creation">
              <input value={d.slug} disabled className="field opacity-60" />
            </Field>
          )}
          <TextArea label="Description" value={d.description} onChange={(v) => set({ description: v })} max={500} rows={3} className="sm:col-span-2" />
        </div>

        <div>
          <p className="mb-3 text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">Pricing</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <NumberInput label="Standard / off-peak rate" prefix="$" suffix="/ hr" value={d.hourlyRate} onChange={(v) => set({ hourlyRate: v ?? 0 })} max={10000} />
            <NumberInput
              label="Peak rate (optional)"
              prefix="$"
              suffix="/ hr"
              value={d.peakRate}
              onChange={(v) => set({ peakRate: v })}
              max={10000}
              hint="Charged from the peak start hour. Leave empty to use the standard rate all day."
            />
          </div>
        </div>

        <div>
          <p className="mb-3 text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">Capacity & booking length</p>
          <div className="grid gap-5 sm:grid-cols-4">
            <NumberInput label="Min players" value={d.minPlayers} onChange={(v) => set({ minPlayers: v ?? 1 })} min={1} max={100} />
            <NumberInput label="Max players" value={d.maxPlayers} onChange={(v) => set({ maxPlayers: v ?? 1 })} min={1} max={100} />
            <Field label="Shortest booking">
              <select value={d.minDurationHours} onChange={(e) => set({ minDurationHours: Number(e.target.value) })} className="field">
                {[1, 2, 3, 4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    {h} hr{h > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Longest booking">
              <select value={d.maxDurationHours} onChange={(e) => set({ maxDurationHours: Number(e.target.value) })} className="field">
                {[1, 2, 3, 4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    {h} hr{h > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>

        <StringList label="Amenities & features" items={d.features} onChange={(v) => set({ features: v })} max={12} maxLength={120} addLabel="Add feature" hint="Shown as bullets on the Games page" />

        <MediaField label="Room photo" value={d.imageUrl ?? ""} onChange={(v) => set({ imageUrl: v })} hint="Landscape photos (4:3 or wider) look best. Leave empty for the default photo." />

        <label className="flex items-center justify-between gap-4 rounded-xl border border-line px-4 py-3.5">
          <span>
            <span className="block text-sm font-medium text-ink">Bookable</span>
            <span className="block text-xs text-mute">Disabled rooms are hidden from the website, WhatsApp and walk-ins. Existing bookings are kept.</span>
          </span>
          <Toggle checked={d.isActive} onChange={(v) => set({ isActive: v })} label="Room bookable" />
        </label>

        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm text-body hover:bg-mist">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-white hover:bg-forest-soft disabled:opacity-50">
            {busy ? "Saving…" : isNew ? "Add room" : "Save room"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PricingCard() {
  const s = useContentSections(["pricing"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const p = s.data.pricing;
  const set = (x: Partial<typeof p>) => s.patch("pricing", x);
  return (
    <>
      <Card title="Pricing rules" text="Apply to every room. Member discounts per band are set in Membership Content.">
        <div className="grid gap-5 sm:grid-cols-3">
          <NumberInput label="Club rental fee" prefix="$" suffix="per booking" value={p.clubRentalFee} onChange={(v) => set({ clubRentalFee: v ?? 0 })} max={1000} />
          <Field label="Standard band starts" hint="Before this hour is Off-Peak">
            <HourSelect label="Standard band starts" value={p.standardStartHour} onChange={(v) => set({ standardStartHour: v })} max={23} />
          </Field>
          <Field label="Peak band starts" hint="Peak rates and the peak member discount apply from here">
            <HourSelect label="Peak band starts" value={p.peakStartHour} onChange={(v) => set({ peakStartHour: v })} max={24} />
          </Field>
        </div>
      </Card>
      <SaveBar
        dirty={s.dirty}
        saving={s.saving}
        error={s.error}
        updatedAt={s.updatedAt.pricing}
        onSave={() => s.save(() => (p.peakStartHour < p.standardStartHour ? "Peak must start at or after the Standard band" : null))}
        onDiscard={s.discard}
      />
    </>
  );
}

export default function RoomsPricing() {
  const { toast, refreshOverview } = useAdmin();
  const router = useRouter();
  const rooms = useLoad(() => adminApi.rooms(), "rooms");
  const [editing, setEditing] = useState<AdminRoom | "new" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(r: AdminRoom) {
    setBusy(r.id);
    try {
      const updated = await adminApi.setRoomActive(r.id, !r.isActive);
      rooms.setData((rooms.data ?? []).map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      toast(`${updated.name} is now ${updated.isActive ? "bookable" : "disabled"}.`);
      refreshOverview();
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageIntro title="Simulator Rooms & Pricing" text="Changes apply immediately to the website, WhatsApp bookings and walk-ins. Existing bookings keep the price they were booked at.">
        <button onClick={() => setEditing("new")} className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-forest-soft">
          <Plus className="h-4 w-4" /> Add room
        </button>
      </PageIntro>

      {rooms.error && <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{rooms.error}</p>}
      {!rooms.data && !rooms.error && <Loading />}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(rooms.data ?? []).map((r) => {
          const img = mediaUrl(r.imageUrl);
          return (
            <article key={r.id} className={cn("flex flex-col overflow-hidden rounded-2xl border bg-white transition", r.isActive ? "border-line" : "border-dashed border-line opacity-75")}>
              <div className="relative aspect-[16/9] bg-[radial-gradient(120%_90%_at_20%_10%,#13961B_0%,#0A5E0F_45%,#0E7C14_100%)]">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-[11px] tracking-[0.18em] text-white/55 uppercase">Default photo</span>
                )}
                <span
                  className={cn(
                    "absolute top-3 left-3 rounded-full px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase",
                    r.isActive ? "bg-white/90 text-forest" : "bg-black/50 text-white",
                  )}
                >
                  {r.isActive ? "● Bookable" : "Disabled"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-[17px] font-semibold text-ink">{r.name}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-mute">/{r.slug}</p>
                  </div>
                  <Toggle checked={r.isActive} onChange={() => toggle(r)} disabled={busy === r.id} label={`${r.name} bookable`} />
                </div>
                {r.description && <p className="mt-3 line-clamp-2 text-[13px] text-body">{r.description}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <dt className="text-[11px] text-mute">Standard</dt>
                    <dd className="font-semibold text-ink tabular-nums">{currency(r.hourlyRate)}/hr</dd>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <dt className="text-[11px] text-mute">Peak</dt>
                    <dd className="font-semibold text-ink tabular-nums">{currency(r.peakRate ?? r.hourlyRate)}/hr</dd>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <dt className="text-[11px] text-mute">Capacity</dt>
                    <dd className="flex items-center gap-1 font-medium text-ink">
                      <Users className="h-3.5 w-3.5 text-mute" /> {r.capacity}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <dt className="text-[11px] text-mute">Booking length</dt>
                    <dd className="font-medium text-ink">
                      {r.minDurationHours === r.maxDurationHours ? `${r.minDurationHours} hr` : `${r.minDurationHours}–${r.maxDurationHours} hrs`}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex items-center justify-between pt-5">
                  <span className="text-[12px] text-mute">{r.confirmedBookings ?? 0} confirmed booking(s)</span>
                  <button onClick={() => setEditing(r)} className="rounded-full border border-line px-4 py-1.5 text-[13px] font-medium text-ink hover:border-forest hover:text-forest">
                    Edit
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-10">
        <PricingCard />
      </div>

      <RoomForm
        room={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved, created) => {
          setEditing(null);
          rooms.setData(created ? [...(rooms.data ?? []), { ...saved, confirmedBookings: 0 }] : (rooms.data ?? []).map((x) => (x.id === saved.id ? { ...x, ...saved } : x)));
          toast(created ? `${saved.name} added — it's live on the website.` : "Saved successfully — the website is updated.");
          refreshOverview();
          router.refresh();
        }}
      />
    </>
  );
}
