"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Flag, Menu, X } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { BRAND } from "@/data/lounge";
import { cn } from "@/lib/format";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/games/", label: "Games" },
  { href: "/lessons/", label: "Lessons" },
  { href: "/memberships/", label: "Memberships" },
];

function isActive(pathname: string, href: string) {
  const clean = (s: string) => (s.length > 1 ? s.replace(/\/$/, "") : s);
  return clean(pathname) === clean(href);
}

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const isHome = isActive(pathname, "/");
  const { bookings, hydrated, openBooking, openDrawer } = useLounge();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));
  // also sync on load / route change (e.g. a refresh restored mid-page)
  useEffect(() => {
    setScrolled(window.scrollY > 24);
  }, [pathname]);

  const count = hydrated ? bookings.length : 0;
  // Transparent, cream-on-dark over the full-bleed home hero; frosted white elsewhere.
  const overlay = isHome && !scrolled && !mobileOpen;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
          overlay ? "border-b border-transparent bg-transparent" : "border-b border-neutral-200/70 bg-white/80 backdrop-blur-md",
        )}
      >
        <nav className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center px-6 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          {overlay ? (
            /* Home-only overlay wordmark: lime mark + white LUCKY SHOT / INDOOR GOLF */
            <Link href="/" aria-label={`${BRAND.name} home`} className="inline-flex items-center gap-2.5 justify-self-start rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#9BE61C]/60">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#9BE61C] text-[#0B2416]">
                <Flag className="h-4 w-4" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-[15px] font-extrabold tracking-[0.06em] text-white">
                  {BRAND.logoTop} {BRAND.logoBottom}
                </span>
                <span className="mt-1 text-[9.5px] font-semibold tracking-[0.32em] text-white/65">INDOOR GOLF</span>
              </span>
            </Link>
          ) : (
            <Link href="/" aria-label={`${BRAND.name} home`} className="inline-flex items-baseline gap-2 justify-self-start rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
              <span className="display text-[22px] leading-none text-forest">{BRAND.logoTop}</span>
              <span className="h-1 w-1 -translate-y-[3px] rounded-full bg-gold" />
              <span className="text-[11px] font-semibold leading-none tracking-[0.42em] text-ink">{BRAND.logoBottom}</span>
            </Link>
          )}

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex flex-col items-center rounded-full px-4 py-2 text-[13.5px] font-medium tracking-[-0.005em] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60",
                      overlay
                        ? active
                          ? "text-white"
                          : "text-white/75 hover:text-white"
                        : active
                          ? "text-forest"
                          : "text-mute hover:text-ink",
                    )}
                  >
                    {l.label}
                    {active && (
                      <motion.span
                        layoutId="nav-dot"
                        className={cn("absolute -bottom-0.5 h-1 w-1 rounded-full", overlay ? "bg-[#9BE61C]" : "bg-emerald")}
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-self-end gap-2 sm:gap-4">
            <button
              onClick={openDrawer}
              className={cn(
                "hidden items-center gap-2 rounded-full px-2 py-1.5 text-[13.5px] font-medium outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                overlay ? "text-white/80 hover:text-white" : "text-mute hover:text-ink",
              )}
            >
              My Bookings
              <span
                className={cn(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                  count > 0 ? (overlay ? "bg-[#9BE61C] text-[#0B2416]" : "bg-forest text-paper") : overlay ? "bg-white/15 text-white/80" : "bg-mist text-mute",
                )}
              >
                {count}
              </span>
            </button>
            <button
              onClick={() => openBooking()}
              className={cn(
                "hidden h-10 items-center gap-2 rounded-full px-5 text-[13.5px] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                overlay ? "bg-[#9BE61C] font-semibold text-[#0B2416] hover:bg-[#8CD414]" : "bg-ink font-medium text-white hover:bg-forest",
              )}
            >
              {BRAND.ctaLabel}
              {overlay && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className={cn(
                "grid h-10 w-10 place-items-center rounded-full outline-none lg:hidden",
                overlay ? "text-paper hover:bg-white/10" : "text-ink hover:bg-mist",
              )}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden border-t border-line bg-paper lg:hidden"
            >
              <div className="px-6 py-4">
                {LINKS.map((l) => {
                  const active = isActive(pathname, l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between border-b border-line py-4 text-[15px] outline-none",
                        active ? "font-semibold text-forest" : "text-body",
                      )}
                    >
                      {l.label}
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-emerald" />}
                    </Link>
                  );
                })}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      openDrawer();
                    }}
                    className="h-11 rounded-full border border-line text-sm font-medium text-ink"
                  >
                    My Bookings ({count})
                  </button>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      openBooking();
                    }}
                    className="h-11 rounded-full bg-forest text-sm font-medium text-white"
                  >
                    {BRAND.ctaLabel}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {/* the header is fixed; reserve its height on every page except the full-bleed home hero */}
      {!isHome && <div aria-hidden className="h-16" />}
    </>
  );
}
