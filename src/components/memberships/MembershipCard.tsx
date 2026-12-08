"use client";

import { useId } from "react";
import { useSite } from "@/context/SiteContext";
import { GOLFER_PATH, GOLFER_VIEWBOX } from "@/components/ui/golferPath";
import type { Plan } from "@/types/lounge";
import { currency } from "@/lib/format";

const GOLD = "linear-gradient(180deg,#FFF1B8 0%,#F4CF62 38%,#D9A93A 70%,#B8862B 100%)";

/**
 * Deep-green member card with a gold frame (matches the membership-card artwork).
 * All sizes are in container units (cqw), so the card scales cleanly at any width.
 */
export default function MembershipCard({ plan, memberName, active }: { plan: Plan; memberName?: string; active?: boolean }) {
  const BRAND = useSite().content.brand;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <div className="@container w-full">
      {/* gold frame */}
      <div
        className="rounded-[4.2cqw] p-[0.55cqw] shadow-[0_30px_60px_-28px_rgb(10_60_14/0.7),0_0_0_1px_rgb(184_134_43/0.4)]"
        style={{ background: "linear-gradient(135deg,#FCE7A0,#D9A93A 30%,#F6D772 55%,#B8862B 80%,#F3D27A)" }}
      >
        <div className="relative aspect-[2.15/1] w-full overflow-hidden rounded-[3.7cqw] bg-[radial-gradient(120%_140%_at_75%_20%,#11621a_0%,#0B4A12_38%,#06300B_100%)] text-white">
          {/* soft sheen */}
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgb(255_255_255/0.06)_55%,transparent_70%)]" />

          {/* golfer silhouette */}
          <svg aria-hidden viewBox={GOLFER_VIEWBOX} className="absolute top-[30%] right-[12%] h-[52%] w-auto opacity-[0.55]">
            <defs>
              <linearGradient id={`mc-g-${uid}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#2C8A31" />
                <stop offset="1" stopColor="#1B6A20" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path d={GOLFER_PATH} fillRule="evenodd" fill={`url(#mc-g-${uid})`} />
          </svg>

          {/* glowing swoosh */}
          <svg aria-hidden viewBox="0 0 400 186" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id={`mc-s-${uid}`} x1="0" x2="1">
                <stop offset="0" stopColor="#2FA236" stopOpacity="0" />
                <stop offset="0.5" stopColor="#3DBB43" stopOpacity="0.55" />
                <stop offset="1" stopColor="#1E8A24" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient id={`mc-l-${uid}`} x1="0" x2="1">
                <stop offset="0" stopColor="#E9C75A" stopOpacity="0" />
                <stop offset="0.55" stopColor="#F4D776" stopOpacity="0.9" />
                <stop offset="1" stopColor="#7FD957" stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <path d="M90 186C170 150 230 140 300 130C350 122 385 95 400 70V186Z" fill={`url(#mc-s-${uid})`} opacity="0.55" />
            <path d="M120 186C190 152 250 142 310 132C355 124 388 100 400 78" fill="none" stroke={`url(#mc-l-${uid})`} strokeWidth="1.1" />
          </svg>

          <div className="relative flex h-full flex-col justify-between px-[6.2cqw] pt-[5.4cqw] pb-[4.8cqw]">
            {/* brand + plan pill */}
            <div className="flex items-start justify-between">
              <p className="flex items-center gap-[2.2cqw] leading-none">
                <span className="text-[5.6cqw] font-extrabold tracking-[-0.01em]">{BRAND.logoTop || "SALEM"}</span>
                <span aria-hidden className="h-[4.2cqw] w-[0.25cqw] bg-[#E9C75A]" />
                <span className="text-[2.6cqw] font-semibold tracking-[0.32em]">{BRAND.logoBottom || "GOLF ZONE"}</span>
              </p>
              <span className="rounded-full border-[0.3cqw] border-[#E9C75A] bg-[#2a3a10]/60 px-[3.2cqw] py-[1cqw] text-[2.3cqw] font-bold tracking-[0.08em] text-[#F4D776] uppercase shadow-[0_0_2cqw_rgb(244_215_118/0.35)]">
                {active ? "Active" : "Annual"}
              </span>
            </div>

            {/* plan + price */}
            <div>
              <p className="text-[2.6cqw] font-semibold tracking-[0.24em] text-white/95 uppercase">Annual Membership</p>
              <p className="mt-[1.2cqw] flex items-baseline gap-[1.6cqw]">
                <span
                  className="bg-clip-text text-[12cqw] leading-[0.95] font-extrabold tracking-[-0.03em] text-transparent drop-shadow-[0_0.6cqw_1.2cqw_rgb(0_0_0/0.35)]"
                  style={{ backgroundImage: GOLD }}
                >
                  {currency(plan.joiningFee)}
                </span>
                <span className="text-[3.6cqw] font-medium text-white/95">/ Year</span>
              </p>
            </div>

            {/* member + id */}
            <div className="flex items-end justify-between gap-[3cqw]">
              <p className="flex min-w-0 items-center gap-[2cqw] text-[2.5cqw] font-semibold tracking-[0.14em] uppercase">
                <svg aria-hidden viewBox="0 0 24 24" className="h-[3.8cqw] w-[3.8cqw] shrink-0" fill="none" stroke="#E9C75A" strokeWidth="2.2">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 21v-1.2A5.8 5.8 0 0 1 10.3 14h3.4a5.8 5.8 0 0 1 5.8 5.8V21Z" />
                </svg>
                <span className="truncate">{memberName || "Member"}</span>
              </p>
              <p className="shrink-0 font-mono text-[2.5cqw] tracking-[0.28em] text-white/95">ID: 0418</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
