"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Calendar, Mail, MapPin, Menu, Phone, User, X } from "@/components/ui/Icons";
import BrandLogo from "@/components/ui/BrandLogo";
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
  const { user, logout, ready } = useAuth();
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
          // transparent over the home hero photo; solid golf green everywhere else (and once you scroll)
          overlay ? "border-b border-transparent bg-transparent" : "border-b border-white/10 bg-forest shadow-[0_8px_24px_-14px_rgb(10_94_15/0.7)]",
        )}
      >
        <nav className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center px-6 sm:px-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-3 xl:gap-6 2xl:grid-cols-[1fr_auto_1fr]">
          {/* official logo — on the home hero photo it sits on a white badge so the dark-green lettering stays readable */}
          <Link
            href="/"
            aria-label={`${BRAND.name} home`}
            className={cn(
              "inline-flex shrink-0 items-center justify-self-start rounded-xl outline-none transition-colors duration-500 focus-visible:ring-2",
              "bg-white/95 px-2 py-1 shadow-[0_6px_18px_-8px_rgb(0_0_0/0.45)] focus-visible:ring-white/60",
            )}
          >
            <BrandLogo alt={BRAND.name} priority className="h-[34px] lg:h-[40px]" />
          </Link>

          <ul className="hidden items-center gap-1 justify-self-center lg:flex">
            {LINKS.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex flex-col items-center rounded-full px-3 py-2 text-[13.5px] whitespace-nowrap xl:px-4 font-medium tracking-[-0.005em] outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60",
                      active ? "font-semibold text-white" : "text-white/90 hover:text-white",
                    )}
                  >
                    <span className="relative">
                      {l.label}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-x-0 -bottom-1 h-px origin-left scale-x-0 bg-white/80 transition-transform duration-300 ease-out",
                          !active && "group-hover:scale-x-100",
                        )}
                      />
                    </span>
                    {active && (
                      <motion.span
                        layoutId="nav-dot"
                        className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-white"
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
                  "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap tabular-nums outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60 lg:inline-flex",
                  "text-white/90 hover:text-white",
                )}
              >
                <Phone className="h-4 w-4" />
                <span className="hidden xl:inline">{ci.phone}</span>
                <span className="sr-only xl:hidden">Call {ci.phone}</span>
              </a>
            )}
            {ready &&
              (user ? (
                <button
                  onClick={logout}
                  title={`Signed in as ${user.username ?? user.email ?? user.firstName}`}
                  className={cn(
                    "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60 sm:inline-flex",
                    "text-white/90 hover:text-white",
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
                    "hidden items-center gap-1.5 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60 sm:inline-flex",
                    "text-white/90 hover:text-white",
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
                "hidden items-center gap-2 rounded-full px-2 py-1.5 text-[13.5px] font-medium whitespace-nowrap outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60 sm:inline-flex",
                "text-white/90 hover:text-white",
              )}
            >
              <Calendar className="h-4 w-4 xl:hidden" aria-hidden />
              <span className="sr-only xl:not-sr-only xl:whitespace-nowrap">My Bookings</span>
              <span
                className={cn(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                  count > 0 ? "bg-white text-forest" : "bg-white/15 text-white",
                )}
              >
                {count}
              </span>
            </button>
            <button
              onClick={() => openBooking()}
              className={cn(
                "hidden h-10 items-center gap-2 rounded-full px-4 text-[13.5px] whitespace-nowrap xl:px-5 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white/60 sm:inline-flex",
                // green over the photo; white on the green header so it stands out
                overlay ? "bg-forest font-semibold text-white hover:bg-forest-soft" : "bg-white font-semibold text-forest hover:bg-tint",
              )}
            >
              {BRAND.ctaLabel}
              {overlay && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className={cn(
                "grid h-10 w-10 place-items-center rounded-full outline-none lg:hidden",
                "text-white hover:bg-white/10",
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
