"use client";

import { useSite } from "@/context/SiteContext";
import type { Plan } from "@/types/lounge";
import { currency } from "@/lib/format";

/** Dark-forest VIP club card (credit-card proportions). */
export default function MembershipCard({ plan, memberName, active }: { plan: Plan; memberName?: string; active?: boolean }) {
  const BRAND = useSite().content.brand;
  return (
    <div className="relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#14532D_0%,#0F3D2E_55%,#0a2015_100%)] p-7 text-paper shadow-[0_30px_60px_-30px_rgb(15_61_46/0.6)] ring-1 ring-gold/40 sm:p-9">
      {/* fine guilloché-style lines */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" viewBox="0 0 400 252" preserveAspectRatio="none">
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx="360" cy="-20" r={60 + i * 18} fill="none" stroke="#EFE6D2" strokeWidth="0.8" />
        ))}
      </svg>
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div className="flex items-baseline gap-2">
            <span className="display text-2xl leading-none">{BRAND.logoTop}</span>
            <span className="h-1 w-1 -translate-y-[3px] rounded-full bg-gold" />
            <span className="text-[10px] font-semibold tracking-[0.42em] text-champagne">{BRAND.logoBottom}</span>
          </div>
          <span className="rounded-full border border-champagne/30 px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-champagne uppercase">
            {active ? "Active" : "Annual"}
          </span>
        </div>

        <div>
          <p className="text-[10px] font-semibold tracking-[0.28em] text-champagne/70 uppercase">Annual Membership</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="display text-5xl sm:text-6xl">{currency(plan.joiningFee)}</span>
            <span className="text-sm text-white/60">/ Year</span>
          </p>
        </div>

        <div className="flex items-end justify-between gap-4 text-[11px] tracking-[0.18em] text-white/60 uppercase">
          <span className="truncate">{memberName || "Member"}</span>
          <span className="font-mono tracking-[0.3em]">LS · 0418</span>
        </div>
      </div>
    </div>
  );
}
