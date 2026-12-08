"use client";

import { useId } from "react";
import Reveal from "@/components/ui/Reveal";
import { ChartUp, Users, VRGoggles } from "@/components/ui/Icons";
import { cn } from "@/lib/format";

/** Hand-drawn brush stroke used under headlines. */
export function Swoosh({ className, color = "#13961B" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 320 24" fill="none" preserveAspectRatio="none" className={cn("block", className)}>
      <path d="M4 19C70 8 170 2 316 6C200 7 110 12 40 21Z" fill={color} />
    </svg>
  );
}

/** Layered fairway curves along the bottom of a section. */
export function FairwayWaves({ className, strong = false }: { className?: string; strong?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden viewBox="0 0 1440 180" preserveAspectRatio="none" className={cn("pointer-events-none absolute inset-x-0 bottom-0 w-full", className)}>
      <defs>
        <linearGradient id={`fw-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#13961B" />
          <stop offset="0.55" stopColor="#0E7C14" />
          <stop offset="1" stopColor="#13961B" />
        </linearGradient>
      </defs>
      <path d="M0 70C260 20 520 60 760 110C1000 160 1220 140 1440 80V180H0Z" fill="#13961B" fillOpacity="0.08" />
      <path d="M0 115C300 70 560 105 820 135C1080 165 1270 150 1440 115V180H0Z" fill="#13961B" fillOpacity="0.12" />
      {strong ? (
        <path d="M0 150C280 120 600 150 900 160C1140 168 1300 150 1440 132V180H0Z" fill={`url(#fw-${id})`} />
      ) : (
        <path d="M0 160C320 135 620 160 920 168C1160 174 1320 160 1440 150V180H0Z" fill="#13961B" fillOpacity="0.18" />
      )}
    </svg>
  );
}

export const FEATURES = [
  { Icon: VRGoggles, label: "Virtual Golf" },
  { Icon: ChartUp, label: "Game Analysis" },
  { Icon: Users, label: "All Skill Levels" },
];

/** "Virtual Golf · Game Analysis · All Skill Levels" — stacked badges (tiles) or an inline row. */
export function FeatureTrio({ variant = "tiles", className }: { variant?: "tiles" | "inline"; className?: string }) {
  if (variant === "inline") {
    return (
      <ul className={cn("flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-0", className)}>
        {FEATURES.map(({ Icon, label }, i) => (
          <Reveal as="li" key={label} delay={0.1 + i * 0.08} y={14} className="flex items-center">
            {i > 0 && <span aria-hidden className="mx-8 hidden h-9 w-[2px] rounded-full bg-forest/50 sm:block lg:mx-12" />}
            <span className="group flex items-center gap-3">
              <Icon className="h-8 w-8 text-forest transition-transform duration-300 group-hover:scale-110" strokeWidth={1.9} />
              <span className="text-[16px] font-bold text-ink sm:text-[17px]">{label}</span>
            </span>
          </Reveal>
        ))}
      </ul>
    );
  }
  return (
    <ul className={cn("flex items-stretch", className)}>
      {FEATURES.map(({ Icon, label }, i) => (
        <Reveal as="li" key={label} delay={0.15 + i * 0.08} y={16} className="flex flex-1 items-stretch">
          {i > 0 && <span aria-hidden className="my-3 w-px shrink-0 bg-gradient-to-b from-transparent via-line to-transparent" />}
          <span className="group flex flex-1 flex-col items-center gap-3 px-2 text-center">
            <span className="grid h-[68px] w-[68px] place-items-center rounded-2xl border border-white bg-gradient-to-b from-white to-tint/70 text-forest shadow-[0_12px_26px_-14px_rgb(14_124_20/0.45)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105 sm:h-[76px] sm:w-[76px]">
              <Icon className="h-9 w-9" strokeWidth={1.9} />
            </span>
            <span className="text-[14px] font-bold text-ink sm:text-[15.5px]">{label}</span>
          </span>
        </Reveal>
      ))}
    </ul>
  );
}
