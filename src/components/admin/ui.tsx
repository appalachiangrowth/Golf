"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";

/** Loads data and exposes { data, loading, error, reload }. Re-runs when `key` changes. */
export function useLoad<T>(fn: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const result = await fnRef.current();
      if (id === seq.current) {
        setData(result);
        setError(null);
      }
    } catch (err) {
      if (id === seq.current) setError(errorMessage(err));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [key, reload]);

  return { data, loading, error, reload, setData };
}

export function PanelHeader({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h2 className="display text-3xl text-ink">{title}</h2>
        {text && <p className="mt-1.5 text-sm text-mute">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok" | "warn"; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        "rounded-lg border px-4 py-2.5 text-sm",
        tone === "error" && "border-red-200 bg-red-50 text-red-700",
        tone === "warn" && "border-amber-200 bg-amber-50 text-amber-800",
        tone === "ok" && "border-emerald/30 bg-emerald/5 text-forest",
        tone === "info" && "border-line bg-ivory text-body",
      )}
    >
      {children}
    </p>
  );
}

const BADGE: Record<string, string> = {
  CONFIRMED: "bg-forest/8 text-forest ring-forest/20",
  ACTIVE: "bg-forest/8 text-forest ring-forest/20",
  CANCELLED: "bg-mist text-mute ring-line",
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  PAID: "bg-forest text-white ring-forest",
  REFUND: "bg-red-50 text-red-700 ring-red-200",
  EXPIRED: "bg-mist text-mute ring-line",
  NEW: "bg-tint text-forest-soft ring-forest/25",
  CONTACTED: "bg-forest/8 text-forest ring-forest/20",
  ADMIN: "bg-tint text-forest-soft ring-forest/25",
  USER: "bg-mist text-body ring-line",
  WEB: "bg-mist text-body ring-line",
  WHATSAPP: "bg-[#25D366]/10 text-[#167a3d] ring-[#25D366]/30",
  WALK_IN: "bg-ink/5 text-ink ring-ink/15",
  LATE: "bg-amber-50 text-amber-800 ring-amber-200",
  MANUAL: "bg-mist text-body ring-line",
};

const LABEL: Record<string, string> = { WALK_IN: "Walk-in", WHATSAPP: "WhatsApp", WEB: "Web", LATE: "Late cancel", PENDING: "Awaiting payment", PAID: "Paid online", REFUND: "Paid: check refund", MANUAL: "Zelle / bank" };

export function Badge({ value }: { value: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase ring-1 ring-inset", BADGE[value] ?? BADGE.USER)}>
      {LABEL[value] ?? value.toLowerCase()}
    </span>
  );
}

export function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-[13px] transition",
        active ? "bg-ink text-white" : "text-body hover:bg-mist hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function SmallButton({
  children,
  onClick,
  tone = "default",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: "default" | "danger" | "dark";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-40",
        tone === "default" && "border border-line bg-paper text-ink hover:border-ink",
        tone === "danger" && "text-red-700 hover:bg-red-50",
        tone === "dark" && "bg-ink text-white hover:bg-forest",
      )}
    >
      {children}
    </button>
  );
}

export function Table({
  head,
  children,
  empty,
  loading,
  emptyText = "Nothing here yet.",
}: {
  head: string[];
  children: React.ReactNode;
  empty: boolean;
  loading: boolean;
  emptyText?: React.ReactNode;
}) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-paper">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-ivory text-[10.5px] tracking-[0.16em] text-mute uppercase">
            {head.map((h, i) => (
              <th key={h || i} className={cn("px-4 py-3 font-semibold", i === head.length - 1 && h === "" && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={cn("divide-y divide-line transition-opacity", loading && "opacity-50")}>{children}</tbody>
      </table>
      {empty && !loading && <div className="px-4 py-12 text-center text-sm text-mute">{emptyText}</div>}
      {empty && loading && <p className="px-4 py-12 text-center text-sm text-mute">Loading…</p>}
    </div>
  );
}

export function FormField({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">{label}</span>
      {children}
    </label>
  );
}

/** Labelled group of buttons (a <label> must not wrap several controls). */
export function FieldGroup({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("block", className)}>
      <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">{label}</span>
      {children}
    </div>
  );
}

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/** YYYY-MM-DD ± days */
export function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}
