"use client";

import Link from "next/link";
import { useSite } from "@/context/SiteContext";
import { cn } from "@/lib/format";

/** Typographic wordmark (text set in Admin → Brand). */
export default function Logo({ light = false }: { light?: boolean }) {
  const BRAND = useSite().content.brand;
  return (
    <Link href="/" aria-label={`${BRAND.name} home`} className="group inline-flex items-baseline gap-2">
      <span className={cn("display text-[22px] leading-none", light ? "text-paper" : "text-forest")}>{BRAND.logoTop}</span>
      {BRAND.logoBottom && <span className={cn("h-1 w-1 translate-y-[-3px] rounded-full", light ? "bg-champagne" : "bg-gold")} />}
      <span
        className={cn(
          "text-[11px] font-semibold leading-none tracking-[0.42em] whitespace-nowrap",
          light ? "text-champagne" : "text-ink",
        )}
      >
        {BRAND.logoBottom}
      </span>
    </Link>
  );
}
