"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import { useLounge } from "@/context/LoungeContext";
import { BRAND, GAMES_COPY, NEWSLETTER_COPY } from "@/data/lounge";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/games/", label: "Games" },
  { href: "/lessons/", label: "Lessons" },
  { href: "/memberships/", label: "Memberships" },
];

export default function Footer() {
  const { openBooking } = useLounge();
  const pathname = usePathname() ?? "/";
  // The Admin Panel is a workspace — no marketing footer there
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="mt-28 bg-forest text-paper">
      <div className="relative z-[2] mx-auto max-w-7xl px-6 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-white/10 py-16 md:flex-row md:items-end">
          <h2 className="display max-w-xl text-4xl text-paper sm:text-5xl">
            {GAMES_COPY.heroTitle}{" "}
            <span className="text-champagne italic">{GAMES_COPY.heroAccent}</span>
          </h2>
          <Button variant="light" size="lg" onClick={() => openBooking()}>
            {BRAND.ctaLabel}
          </Button>
        </div>

        <div className="grid gap-12 py-14 md:grid-cols-12">
          <div className="md:col-span-4">
            <Logo light />
            <p className="mt-5 text-sm text-white/60">{BRAND.tagline}</p>
          </div>
          <nav className="md:col-span-3">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-champagne/80 uppercase">Explore</p>
            <ul className="mt-5 space-y-3 text-sm text-white/75">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition hover:text-paper">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="md:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-champagne/80 uppercase">Newsletter</p>
            <p className="mt-5 text-[15px] leading-relaxed text-paper">{NEWSLETTER_COPY.title}</p>
            <p className="mt-2 text-sm text-white/60">{NEWSLETTER_COPY.text}</p>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-white/10 py-6 text-xs text-white/45 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <p>{BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
