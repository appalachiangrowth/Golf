"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash, Upload } from "@/components/ui/Icons";
import { cn } from "@/lib/format";
import { isVideo, mediaUrl } from "@/services/content";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi } from "@/services/adminApi";
import type { ContentKey, SiteContentData } from "@/data/siteDefaults";
import { useAdmin } from "./AdminShell";
import { describeSize, MAX_UPLOAD_IMAGE_BYTES, prepareImageForUpload, UPLOADABLE_IMAGE_TYPES } from "@/lib/image";

/* ------------------------------------------------------------------ */
/* Loading / saving CMS sections                                       */
/* ------------------------------------------------------------------ */

type Sections<K extends ContentKey> = { [P in K]: SiteContentData[P] };

/**
 * Loads one or more content sections, tracks unsaved edits and saves them
 * (validated server-side). The public site picks changes up on its next page load.
 */
export function useContentSections<K extends ContentKey>(keys: K[]) {
  const { toast } = useAdmin();
  const router = useRouter();
  const keyStr = keys.join(",");
  const [data, setData] = useState<Sections<K> | null>(null);
  const [saved, setSaved] = useState<Sections<K> | null>(null);
  const [defaults, setDefaults] = useState<Sections<K> | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Partial<Record<K, string>>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback(
    (src: SiteContentData) => Object.fromEntries(keyStr.split(",").map((k) => [k, structuredClone(src[k as K])])) as Sections<K>,
    [keyStr],
  );

  useEffect(() => {
    adminApi
      .content()
      .then((res) => {
        setData(pick(res.content));
        setSaved(pick(res.content));
        setDefaults(pick(res.defaults));
        setUpdatedAt(res.updatedAt as Partial<Record<K, string>>);
      })
      .catch((err) => setLoadError(errorMessage(err)));
  }, [pick]);

  const dirtyKeys = useMemo(
    () => (data && saved ? (keyStr.split(",") as K[]).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(saved[k])) : []),
    [data, saved, keyStr],
  );

  // warn before leaving with unsaved edits
  useEffect(() => {
    if (!dirtyKeys.length) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirtyKeys.length]);

  function set<P extends K>(key: P, value: SiteContentData[P]) {
    setData((d) => (d ? { ...d, [key]: value } : d));
    setError(null);
  }

  function patch<P extends K>(key: P, partial: Partial<SiteContentData[P]>) {
    setData((d) => (d ? { ...d, [key]: { ...d[key], ...partial } } : d));
    setError(null);
  }

  async function save(validate?: () => string | null) {
    if (!data || saving) return;
    const problem = validate?.();
    if (problem) {
      setError(problem);
      toast(problem, "error");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const next = { ...data };
      for (const k of dirtyKeys) {
        const res = await adminApi.saveContent(k, data[k]);
        next[k] = res.data as Sections<K>[K];
        setUpdatedAt((u) => ({ ...u, [k]: res.updatedAt }));
      }
      setData(next);
      setSaved(structuredClone(next));
      toast("Saved successfully — the website is updated.");
      router.refresh(); // refresh live content used across the app
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      toast(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (saved) setData(structuredClone(saved));
    setError(null);
  }

  function loadDefaults() {
    if (defaults) setData((d) => (d ? { ...d, ...structuredClone(defaults) } : d));
  }

  return { data, set, patch, save, discard, loadDefaults, dirty: dirtyKeys.length > 0, saving, error, loadError, updatedAt };
}

/* ------------------------------------------------------------------ */
/* Layout pieces                                                       */
/* ------------------------------------------------------------------ */

export function PageIntro({ title, text, children }: { title: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h2 className="display text-[34px] leading-tight text-ink">{title}</h2>
        {text && <p className="mt-2 text-[14.5px] leading-relaxed text-body">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, text, children, className, aside }: { title?: string; text?: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(10_94_15/0.04)] sm:p-7", className)}>
      {(title || aside) && (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-[16px] font-semibold text-ink">{title}</h3>}
            {text && <p className="mt-1 text-[13.5px] text-mute">{text}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, children, className, count }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string; count?: [number, number] }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-[12.5px] font-medium text-ink">{label}</span>
        {count && <span className={cn("text-[11px] tabular-nums", count[0] > count[1] ? "text-red-600" : "text-mute")}>{count[0]}/{count[1]}</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] leading-snug text-mute">{hint}</span>}
    </label>
  );
}

export function TextInput({ label, value, onChange, max = 200, hint, placeholder, className, type = "text", onBlur, inputMode, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; max?: number; hint?: React.ReactNode; placeholder?: string; className?: string; type?: string;
  onBlur?: () => void; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; autoComplete?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className} count={max <= 120 ? [value.length, max] : undefined}>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} inputMode={inputMode} autoComplete={autoComplete} placeholder={placeholder} maxLength={max} className="field" />
    </Field>
  );
}

export function TextArea({ label, value, onChange, max = 1200, hint, rows = 4, className }: {
  label: string; value: string; onChange: (v: string) => void; max?: number; hint?: React.ReactNode; rows?: number; className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className} count={[value.length, max]}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} maxLength={max} className="field resize-y leading-relaxed" />
    </Field>
  );
}

export function NumberInput({ label, value, onChange, min = 0, max = 100000, prefix, suffix, hint, className }: {
  label: string; value: number | null; onChange: (v: number | null) => void; min?: number; max?: number; prefix?: string; suffix?: string; hint?: React.ReactNode; className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <span className="relative block">
        {prefix && <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-mute">{prefix}</span>}
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? null : Math.round(Number(e.target.value)))}
          className={cn("field tabular-nums", prefix && "!pl-8", suffix && "!pr-14")}
        />
        {suffix && <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-mute">{suffix}</span>}
      </span>
    </Field>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50", checked ? "bg-forest" : "bg-[#D6D9D4]")}
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export const HOUR_OPTIONS = Array.from({ length: 25 }, (_, h) => h);
export function hourText(h: number) {
  if (h === 0) return "12:00 AM";
  if (h === 24) return "12:00 AM (midnight)";
  if (h === 12) return "12:00 PM";
  return h < 12 ? `${h}:00 AM` : `${h - 12}:00 PM`;
}

export function HourSelect({ value, onChange, min = 0, max = 24, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} className="field !py-2 text-sm">
      {HOUR_OPTIONS.filter((h) => h >= min && h <= max).map((h) => (
        <option key={h} value={h}>
          {hourText(h)}
        </option>
      ))}
    </select>
  );
}

/* ------------------------------------------------------------------ */
/* Lists                                                               */
/* ------------------------------------------------------------------ */

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function RowTools({ i, n, onMove, onRemove, removeLabel }: { i: number; n: number; onMove: (dir: -1 | 1) => void; onRemove: () => void; removeLabel: string }) {
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <button type="button" onClick={() => onMove(-1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-mist hover:text-ink disabled:opacity-30" aria-label="Move up">
        <ArrowUp className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={i === n - 1} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-mist hover:text-ink disabled:opacity-30" aria-label="Move down">
        <ArrowDown className="h-4 w-4" />
      </button>
      <button type="button" onClick={onRemove} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-red-50 hover:text-red-700" aria-label={removeLabel}>
        <Trash className="h-4 w-4" />
      </button>
    </span>
  );
}

export function AddButton({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-forest/30 px-4 py-2 text-[13px] font-medium text-forest transition hover:border-forest hover:bg-forest/5 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Plus className="h-4 w-4" /> {children}
    </button>
  );
}

/** Editable list of short strings with add / remove / reorder. */
export function StringList({ label, items, onChange, max = 10, maxLength = 200, placeholder, hint, addLabel = "Add item" }: {
  label: string; items: string[]; onChange: (v: string[]) => void; max?: number; maxLength?: number; placeholder?: string; hint?: React.ReactNode; addLabel?: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[12.5px] font-medium text-ink">{label}</p>
      <div className="space-y-2">
        {items.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={v}
              maxLength={maxLength}
              placeholder={placeholder}
              onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
              className="field !py-2.5"
              aria-label={`${label} ${i + 1}`}
            />
            <RowTools i={i} n={items.length} onMove={(d) => onChange(move(items, i, d))} onRemove={() => onChange(items.filter((_, j) => j !== i))} removeLabel={`Remove ${label} ${i + 1}`} />
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <AddButton onClick={() => onChange([...items, ""])} disabled={items.length >= max}>
          {addLabel}
        </AddButton>
        {hint && <span className="text-[12px] text-mute">{hint}</span>}
      </div>
    </div>
  );
}

/** Repeating group of fields (cards, FAQs, packages…) with add / remove / reorder. */
export function Repeater<T>({ items, onChange, render, blank, max = 20, addLabel, itemLabel }: {
  items: T[];
  onChange: (v: T[]) => void;
  render: (item: T, update: (patch: Partial<T>) => void, i: number) => React.ReactNode;
  blank: () => T;
  max?: number;
  addLabel: string;
  itemLabel: (item: T, i: number) => string;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-xl border border-line bg-[#FBFBF9] p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="truncate text-[12.5px] font-semibold text-ink">
              <span className="mr-2 text-mute tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              {itemLabel(item, i)}
            </p>
            <RowTools i={i} n={items.length} onMove={(d) => onChange(move(items, i, d))} onRemove={() => onChange(items.filter((_, j) => j !== i))} removeLabel={`Remove ${itemLabel(item, i)}`} />
          </div>
          {render(item, (p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x))), i)}
        </div>
      ))}
      <AddButton onClick={() => onChange([...items, blank()])} disabled={items.length >= max}>
        {addLabel}
      </AddButton>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

/** Image/video picker: paste a URL or upload a file (stored by the API under /uploads). */
export function MediaField({ label, value, onChange, accept = "image/*", hint }: {
  label: string; value: string; onChange: (v: string) => void; accept?: string; hint?: React.ReactNode;
}) {
  const { toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const src = mediaUrl(value);

  async function upload(file: File) {
    setBusy(true);
    try {
      const res = await adminApi.upload(await prepareImageForUpload(file));
      onChange(res.url);
      toast(`${res.type === "video" ? "Video" : "Image"} uploaded — remember to save.`, "info");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <p className="mb-1.5 text-[12.5px] font-medium text-ink">{label}</p>
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-line bg-[radial-gradient(120%_90%_at_20%_10%,#13961B_0%,#0A5E0F_45%,#0E7C14_100%)] sm:w-56">
          {src &&
            (isVideo(src) ? (
              <video src={src} className="h-full w-full object-cover" muted autoPlay loop playsInline />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="h-full w-full object-cover" />
            ))}
          {!src && <span className="absolute inset-0 grid place-items-center text-[11px] tracking-[0.18em] text-white/60 uppercase">Default</span>}
        </div>
        <div className="flex-1 space-y-3">
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload a file" className="field" aria-label={`${label} URL`} />
          <div className="flex flex-wrap items-center gap-2">
            <input ref={input} type="file" accept={accept} className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-[13px] font-medium text-white transition hover:bg-forest-soft disabled:opacity-50"
            >
              <Upload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload file"}
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className="rounded-full px-3 py-2 text-[13px] text-mute hover:text-ink">
                Use default
              </button>
            )}
          </div>
          {hint && <p className="text-[12px] text-mute">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Save bar                                                            */
/* ------------------------------------------------------------------ */

export function SaveBar({ dirty, saving, onSave, onDiscard, onDefaults, error, updatedAt }: {
  dirty: boolean; saving: boolean; onSave: () => void; onDiscard: () => void; onDefaults?: () => void; error?: string | null; updatedAt?: string;
}) {
  return (
    <div className={cn("z-20 mt-8", dirty && "sticky bottom-4")}>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 shadow-[0_18px_40px_-20px_rgb(10_94_15/0.45)] backdrop-blur-md transition-colors",
          dirty ? "border-forest/40 bg-[#F4FBF4]/95" : "border-line bg-white/90",
        )}
      >
        <p className="text-[13px] text-body">
          {error ? (
            <span className="text-red-700">{error}</span>
          ) : dirty ? (
            <span className="font-medium text-ink">You have unsaved changes</span>
          ) : updatedAt ? (
            `Last saved ${new Date(updatedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`
          ) : (
            "Showing the default content"
          )}
        </p>
        <div className="flex items-center gap-2">
          {onDefaults && (
            <button type="button" onClick={onDefaults} className="rounded-full px-3 py-2 text-[13px] text-mute hover:text-ink">
              Load defaults
            </button>
          )}
          <button type="button" onClick={onDiscard} disabled={!dirty || saving} className="rounded-full px-4 py-2 text-[13px] text-body hover:bg-mist disabled:opacity-40">
            Discard
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty || saving}
            className="rounded-full bg-forest px-5 py-2 text-[13.5px] font-medium text-white transition hover:bg-forest-soft disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Loading({ error }: { error?: string | null }) {
  return error ? (
    <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
  ) : (
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Slideshow manager (hero background photos)                          */
/* ------------------------------------------------------------------ */

const SLIDE_SPEEDS = [1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000];

/** Upload, reorder and remove the photos of a crossfading slideshow. */
export function SlideshowField({ slides, onChange, slideMs, onSpeedChange, defaults, max = 30 }: {
  slides: string[];
  onChange: (v: string[]) => void;
  slideMs: number;
  onSpeedChange: (ms: number) => void;
  defaults: string[];
  max?: number;
}) {
  const { toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const room = max - slides.length;
  const brokenCount = slides.filter((src) => broken[src]).length;

  async function uploadMany(files: FileList) {
    const all = Array.from(files);
    const rejected: string[] = [];
    const accepted = all.filter((f) => {
      if (!UPLOADABLE_IMAGE_TYPES.includes(f.type)) {
        rejected.push(`“${f.name}” isn’t a JPG, PNG, WebP, AVIF or GIF${/\.hei[cf]$/i.test(f.name) ? " (iPhone HEIC — export it as JPG first)" : ""}`);
        return false;
      }
      return true;
    });
    if (accepted.length > room) toast(`Only ${room} more photo${room === 1 ? "" : "s"} fit (max ${max}) — the rest were skipped.`, "info");
    const queue = accepted.slice(0, Math.max(0, room));
    const added: string[] = [];
    for (const [i, original] of queue.entries()) {
      setBusy(`Uploading ${i + 1} of ${queue.length}…`);
      try {
        const file = await prepareImageForUpload(original);
        if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
          rejected.push(`“${original.name}” is ${describeSize(file.size)} — photos must be 8 MB or smaller`);
          continue;
        }
        const res = await adminApi.upload(file);
        added.push(res.url);
      } catch (err) {
        rejected.push(`“${original.name}”: ${errorMessage(err)}`);
      }
    }
    if (added.length) {
      onChange([...slides, ...added]);
      toast(`${added.length} photo${added.length === 1 ? "" : "s"} uploaded — click “Save changes” to publish.`, "info");
    }
    if (rejected.length) {
      toast(rejected.length === 1 ? `Upload failed — ${rejected[0]}` : `${rejected.length} photos failed: ${rejected.join(" · ")}`, "error");
    }
    setBusy(null);
    if (input.current) input.current.value = "";
  }

  function addLink() {
    const v = link.trim();
    if (!/^(https?:\/\/|\/)\S+$/i.test(v)) return toast("Paste an image link starting with https:// (or a /path in your site).", "error");
    onChange([...slides, v]);
    setLink("");
  }

  const moveTo = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] font-medium text-ink">
          {slides.length} photo{slides.length === 1 ? "" : "s"}
          <span className="ml-2 font-normal text-mute">· one full loop ≈ {Math.round((slides.length * slideMs) / 1000)} s</span>
        </p>
        <label className="flex items-center gap-2 text-[12.5px] text-body">
          Each photo shows for
          <select value={slideMs} onChange={(e) => onSpeedChange(Number(e.target.value))} className="field !w-auto !py-1.5 !pr-8 !text-[12.5px]">
            {Array.from(new Set([...SLIDE_SPEEDS, slideMs])).sort((a, b) => a - b).map((ms) => (
              <option key={ms} value={ms}>
                {ms / 1000} s
              </option>
            ))}
          </select>
        </label>
      </div>

      {brokenCount > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-[12.5px] text-red-800">
          <span>
            {brokenCount} photo{brokenCount === 1 ? "" : "s"} can’t be loaded (the file is missing on the server). They’re hidden on the website.
          </span>
          <button type="button" onClick={() => onChange(slides.filter((src) => !broken[src]))} className="rounded-full bg-red-600 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-red-700">
            Remove broken photos
          </button>
        </div>
      )}

      {slides.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-mute">
          No photos yet — the hero shows a plain green background. Upload a few photos below.
        </p>
      ) : (
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {slides.map((src, i) => (
            <li key={`${i}-${src}`} className="group overflow-hidden rounded-xl border border-line bg-white">
              <div className="relative aspect-video bg-[radial-gradient(120%_90%_at_20%_10%,#13961B_0%,#0A5E0F_45%,#0E7C14_100%)]">
                {broken[src] ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-red-50 px-3 text-center">
                    <span className="text-[12px] font-semibold text-red-700">File missing</span>
                    <span className="text-[11px] leading-snug text-red-700/80">This image can’t be loaded — remove it.</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaUrl(src) ?? src}
                    alt={`Slide ${i + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    onError={() => setBroken((b) => ({ ...b, [src]: true }))}
                    onLoad={() => broken[src] && setBroken((b) => ({ ...b, [src]: false }))}
                  />
                )}
                <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">{i + 1}</span>
                {i === 0 && <span className="absolute top-2 right-2 rounded-full bg-forest px-2 py-0.5 text-[10.5px] font-semibold text-white">Shown first</span>}
              </div>
              <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                <div className="flex gap-0.5">
                  <button type="button" onClick={() => moveTo(i, -1)} disabled={i === 0} className="rounded-md p-1.5 text-mute transition hover:bg-mist hover:text-ink disabled:opacity-30" aria-label={`Move photo ${i + 1} earlier`} title="Move earlier">
                    <ArrowUp className="h-4 w-4 -rotate-90" />
                  </button>
                  <button type="button" onClick={() => moveTo(i, 1)} disabled={i === slides.length - 1} className="rounded-md p-1.5 text-mute transition hover:bg-mist hover:text-ink disabled:opacity-30" aria-label={`Move photo ${i + 1} later`} title="Move later">
                    <ArrowDown className="h-4 w-4 -rotate-90" />
                  </button>
                </div>
                <button type="button" onClick={() => onChange(slides.filter((_, j) => j !== i))} className="rounded-md p-1.5 text-mute transition hover:bg-red-50 hover:text-red-600" aria-label={`Remove photo ${i + 1}`} title="Remove">
                  <Trash className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input ref={input} type="file" accept={UPLOADABLE_IMAGE_TYPES.join(",")} multiple hidden onChange={(e) => e.target.files && uploadMany(e.target.files)} />
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={!!busy || room <= 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-forest-soft disabled:opacity-50"
        >
          <Upload className="h-4 w-4" /> {busy ?? "Upload photos"}
        </button>
        <div className="flex min-w-0 flex-1 gap-2">
          <input value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())} placeholder="…or paste an image link (https://…)" className="field !py-2.5" aria-label="Image link" />
          <button type="button" onClick={addLink} disabled={!link.trim() || room <= 0} className="shrink-0 rounded-full border border-line px-4 text-[13px] font-medium text-ink transition hover:border-forest disabled:opacity-40">
            Add
          </button>
        </div>
        <button type="button" onClick={() => onChange([...defaults])} className="shrink-0 text-[12.5px] font-medium text-mute underline underline-offset-4 hover:text-ink">
          Restore original photos
        </button>
      </div>
      <p className="mt-2 text-[12px] text-mute">
        Select several photos at once (JPG, PNG, WebP, AVIF). Landscape photos at least 1920 px wide look best — large photos are automatically resized to 2560 px before uploading. Up to {max} photos.
      </p>
    </div>
  );
}
