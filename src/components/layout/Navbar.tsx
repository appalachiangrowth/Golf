"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Calendar, Flag, Mail, MapPin, Menu, Phone, User, X } from "@/components/ui/Icons";
import { useAuth } from "@/context/AuthContext";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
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
  const { user, isAdmin, logout, ready } = useAuth();
  const site = useSite();
  const BRAND = site.content.brand;
  const ci = site.contactInfo;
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

  // The Admin Panel has its own sidebar + top bar
  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
          overlay ? "border-b border-transparent bg-transparent" : "border-b border-neutral-200/70 bg-white/80 backdrop-blur-md",
        )}
      >
        <nav className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center px-6 sm:px-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-3 xl:gap-6 2xl:grid-cols-[1fr_auto_1fr]">
          {overlay ? (
            /* Home-only overlay wordmark: brass mark + white brand name / INDOOR GOLF */
            <Link href="/" aria-label={`${BRAND.name} home`} className="inline-flex shrink-0 items-center gap-2.5 justify-self-start whitespace-nowrap rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059]/60">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#C5A059] text-[#0F3D2E]">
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
            <Link href="/" aria-label={`${BRAND.name} home`} className="inline-flex shrink-0 items-baseline gap-2 justify-self-start whitespace-nowrap rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
              <span className="display text-[22px] leading-none text-forest">{BRAND.logoTop}</span>
              <span className="h-1 w-1 -translate-y-[3px] rounded-full bg-gold" />
              <span className="text-[11px] font-semibold leading-none tracking-[0.42em] text-ink">{BRAND.logoBottom}</span>
            </Link>
          )}

          <ul className="hidden items-center gap-1 justify-self-center lg:flex">
            {LINKS.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex flex-col items-center rounded-full px-3 py-2 text-[13.5px] whitespace-nowrap xl:px-4 font-medium tracking-[-0.005em] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60",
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
                        className={cn("absolute -bottom-0.5 h-1 w-1 rounded-full", overlay ? "bg-[#C5A059]" : "bg-emerald")}
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex shrink-0 items-center justify-self-end gap-2 sm:gap-4 lg:gap-1.5 xl:gap-4">
            {ci.phoneHref && (
              <a
                href={ci.phoneHref}
                title={`Call ${BRAND.name}`}
                className={cn(
                  "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap tabular-nums outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 lg:inline-flex",
                  overlay ? "text-white/80 hover:text-white" : "text-mute hover:text-ink",
                )}
              >
                <Phone className="h-4 w-4" />
                <span className="hidden xl:inline">{ci.phone}</span>
                <span className="sr-only xl:hidden">Call {ci.phone}</span>
              </a>
            )}
            {ready && isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "hidden h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] whitespace-nowrap font-semibold tracking-[0.04em] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                  overlay ? "border-white/25 text-white hover:bg-white/10" : "border-gold/50 bg-champagne/40 text-forest hover:bg-champagne",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", overlay ? "bg-[#C5A059]" : "bg-gold")} />
                <span className="2xl:hidden">Admin</span>
                <span className="hidden 2xl:inline">Admin Panel</span>
              </Link>
            )}
            {ready &&
              (user ? (
                <button
                  onClick={logout}
                  title={`Signed in as ${user.username ?? user.email ?? user.firstName}`}
                  className={cn(
                    "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                    overlay ? "text-white/80 hover:text-white" : "text-mute hover:text-ink",
                  )}
                >
                  <User className="h-4 w-4" />
                  <span className="hidden 2xl:inline">Sign Out</span>
                  <span className="sr-only 2xl:hidden">Sign Out</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className={cn(
                    "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                    overlay ? "text-white/80 hover:text-white" : "text-mute hover:text-ink",
                  )}
                >
                  <User className="h-4 w-4" />
                  <span className="hidden 2xl:inline">Sign In</span>
                  <span className="sr-only 2xl:hidden">Sign In</span>
                </Link>
              ))}
            <button
              onClick={openDrawer}
              className={cn(
                "hidden items-center gap-2 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                overlay ? "text-white/80 hover:text-white" : "text-mute hover:text-ink",
              )}
            >
              <Calendar className="h-4 w-4 xl:hidden" aria-hidden />
              <span className="sr-only xl:not-sr-only">My Bookings</span>
              <span
                className={cn(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                  count > 0 ? (overlay ? "bg-[#C5A059] text-[#0F3D2E]" : "bg-forest text-paper") : overlay ? "bg-white/15 text-white/80" : "bg-mist text-mute",
                )}
              >
                {count}
              </span>
            </button>
            <button
              onClick={() => openBooking()}
              className={cn(
                "hidden h-10 items-center gap-2 rounded-full px-4 text-[13.5px] whitespace-nowrap xl:px-5 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gold/60 sm:inline-flex",
                overlay ? "bg-[#C5A059] font-semibold text-[#0F3D2E] hover:bg-[#B8924A]" : "bg-ink font-medium text-white hover:bg-forest",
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
                {ready && isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between border-b border-line py-4 text-[15px] font-semibold text-forest outline-none"
                  >
                    Admin Panel
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  </Link>
                )}
                {ready &&
                  (user ? (
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center justify-between border-b border-line py-4 text-left text-[15px] text-body outline-none"
                    >
                      Sign Out
                      <span className="text-xs text-mute">{user.username ?? user.email ?? user.firstName}</span>
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between border-b border-line py-4 text-[15px] text-body outline-none"
                    >
                      Sign In
                    </Link>
                  ))}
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
                {ci.hasAny && (
                  <ul className="mt-6 space-y-3 rounded-2xl bg-mist px-5 py-4 text-sm text-body">
                    {ci.phoneHref && (
                      <li>
                        <a href={ci.phoneHref} className="flex items-center gap-3 text-ink">
                          <Phone className="h-4 w-4 text-forest" /> {ci.phone}
                        </a>
                      </li>
                    )}
                    {ci.emailHref && (
                      <li>
                        <a href={ci.emailHref} className="flex items-center gap-3 break-all text-ink">
                          <Mail className="h-4 w-4 shrink-0 text-forest" /> {ci.email}
                        </a>
                      </li>
                    )}
                    {ci.address && (
                      <li>
                        <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> {ci.addressLine}
                        </a>
                      </li>
                    )}
                  </ul>
                )}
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
