"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import { Mail, MapPin, Phone } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { groupHours } from "@/lib/hours";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/games/", label: "Games" },
  { href: "/lessons/", label: "Lessons" },
  { href: "/memberships/", label: "Memberships" },
];

const SOCIAL_LABEL: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", x: "X" };

export default function Footer() {
  const { openBooking } = useLounge();
  const { content } = useSite();
  const pathname = usePathname() ?? "/";
  // The Admin Panel is a workspace — no marketing footer there
  if (pathname.startsWith("/admin")) return null;

  const { brand, games, contact, hours } = content;
  const socials = Object.entries(contact.socials).filter(([, url]) => !!url);
  const hasContact = contact.address || contact.phone || contact.email;

  return (
    <footer className="mt-28 bg-forest text-paper">
      <div className="relative z-[2] mx-auto max-w-7xl px-6 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-white/10 py-16 md:flex-row md:items-end">
          <h2 className="display max-w-xl text-4xl text-paper sm:text-5xl">
            {games.heroTitle} <span className="text-gold italic">{games.heroAccent}</span>
          </h2>
          <Button variant="light" size="lg" onClick={() => openBooking()}>
            {brand.ctaLabel}
          </Button>
        </div>

        <div className="grid gap-12 py-14 md:grid-cols-12">
          <div className="md:col-span-4">
            <Logo light />
            <p className="mt-5 text-sm text-white/60">{brand.tagline}</p>
            {hasContact && (
              <ul className="mt-7 space-y-3 text-sm text-white/75">
                {contact.address && (
                  <li className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    {contact.mapUrl ? (
                      <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="whitespace-pre-line transition hover:text-paper">
                        {contact.address}
                      </a>
                    ) : (
                      <span className="whitespace-pre-line">{contact.address}</span>
                    )}
                  </li>
                )}
                {contact.phone && (
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="transition hover:text-paper">
                      {contact.phone}
                    </a>
                  </li>
                )}
                {contact.email && (
                  <li className="flex gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <a href={`mailto:${contact.email}`} className="transition hover:text-paper">
                      {contact.email}
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>
          <nav className="md:col-span-2">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-gold uppercase">Explore</p>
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
          <div className="md:col-span-3">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-gold uppercase">Opening Hours</p>
            <dl className="mt-5 space-y-2 text-sm">
              {groupHours(hours.days).map((g) => (
                <div key={g.label} className="flex justify-between gap-4">
                  <dt className="text-white/60">{g.label}</dt>
                  <dd className="text-white/85 tabular-nums">{g.hours}</dd>
                </div>
              ))}
            </dl>
            {hours.note && <p className="mt-3 text-xs text-white/50">{hours.note}</p>}
          </div>
          <div className="md:col-span-3">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-gold uppercase">Newsletter</p>
            <p className="mt-5 text-[15px] leading-relaxed text-paper">{contact.newsletterTitle}</p>
            <p className="mt-2 text-sm text-white/60">{contact.newsletterText}</p>
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {socials.map(([k, url]) => (
                  <li key={k}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 transition hover:border-gold hover:text-paper"
                    >
                      {SOCIAL_LABEL[k] ?? k}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-white/10 py-6 text-xs text-white/45 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>
          <p>{brand.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
