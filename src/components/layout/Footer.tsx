"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SVGProps } from "react";
import { Clock, Flag, Mail, MapPin, Phone, WhatsApp } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { groupHours } from "@/lib/hours";

/* ------------------------------------------------------------------ */
/* Social icons (simple 24×24 glyphs, drawn in currentColor)           */
/* ------------------------------------------------------------------ */

type IconProps = SVGProps<SVGSVGElement>;
const Svg = ({ children, ...p }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    {children}
  </svg>
);

const SOCIAL: Record<string, { label: string; Icon: (p: IconProps) => React.ReactElement }> = {
  facebook: {
    label: "Facebook",
    Icon: (p) => (
      <Svg {...p}>
        <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z" />
      </Svg>
    ),
  },
  instagram: {
    label: "Instagram",
    Icon: (p) => (
      <Svg {...p} fill="none" stroke="currentColor" strokeWidth={1.8}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </Svg>
    ),
  },
  tiktok: {
    label: "TikTok",
    Icon: (p) => (
      <Svg {...p}>
        <path d="M16.6 3c.3 2.3 1.6 3.7 3.9 3.9v2.6c-1.4.1-2.7-.3-3.9-1.1v5.9c0 3.6-2.8 5.7-5.7 5.7-3.2 0-5.4-2.6-5.2-5.6.2-3 2.9-5.2 6-4.8v2.8c-.4-.1-.8-.2-1.2-.1-1.3.1-2.2 1.1-2.1 2.3.1 1.2 1.1 2 2.3 1.9 1.2-.1 2-1.1 2-2.3V3h3.9Z" />
      </Svg>
    ),
  },
  youtube: {
    label: "YouTube",
    Icon: (p) => (
      <Svg {...p}>
        <path d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
      </Svg>
    ),
  },
  x: {
    label: "X",
    Icon: (p) => (
      <Svg {...p}>
        <path d="M17.8 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-5.9-5.5 5.9h-3l7-7.9L2.1 3.5h6.2l4.3 5.4 5.2-5.4Zm-1 15.3h1.7L7.3 5.1H5.5l11.3 13.7Z" />
      </Svg>
    ),
  },
};

/* ------------------------------------------------------------------ */

/** Column heading with a short gold underline bar. */
function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h3 className="text-[17px] font-bold tracking-[-0.01em] text-paper">{children}</h3>
      <span aria-hidden className="mt-3 block h-[3px] w-10 rounded-full bg-gold" />
    </div>
  );
}

const circleBtn =
  "grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-champagne transition-colors duration-300 hover:border-gold hover:bg-gold hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60";

const linkBase = "group inline-flex items-center gap-2.5 text-[15px] transition-colors";
const linkCls = `${linkBase} text-white/70 hover:text-paper`;
const linkDot = <span aria-hidden className="h-1 w-1 rounded-full bg-gold/60 transition-colors group-hover:bg-gold" />;

export default function Footer() {
  const { openBooking } = useLounge();
  const { content, contactInfo: ci } = useSite();
  const pathname = usePathname() ?? "/";
  // The Admin Panel is a workspace — no marketing footer there
  if (pathname.startsWith("/admin")) return null;

  const { brand, contact, hours } = content;
  const socials = Object.entries(contact.socials).filter(([k, url]) => !!url && SOCIAL[k]);
  const wa = contact.whatsappNumber?.replace(/\D/g, "");
  const year = new Date().getFullYear();

  const contactItems = [
    ci.phone && { Icon: Phone, label: "Phone", value: ci.phone, href: ci.phoneHref || undefined },
    ci.email && { Icon: Mail, label: "Email", value: ci.email, href: ci.emailHref || undefined },
    ci.address && { Icon: MapPin, label: "Address", value: ci.addressLine, href: ci.mapHref || undefined, external: true },
  ].filter(Boolean) as { Icon: typeof Phone; label: string; value: string; href?: string; external?: boolean }[];

  return (
    <footer className="relative mt-28 overflow-hidden bg-forest text-paper">
      {/* soft brass glow */}
      <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgb(197_160_89/0.12)_0%,transparent_65%)]" />

      <div className="relative z-[2] mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid gap-x-10 gap-y-14 py-20 sm:grid-cols-2 lg:grid-cols-4 lg:py-24 xl:gap-x-14">
          {/* 1 · Brand & socials */}
          <div>
            <Link href="/" aria-label={`${brand.name} home`} className="inline-flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-forest">
                <Flag className="h-5 w-5" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-[17px] font-extrabold tracking-[0.05em] whitespace-nowrap text-paper uppercase">{brand.name}</span>
                <span className="mt-1.5 text-[10px] font-semibold tracking-[0.32em] text-champagne/70 uppercase">Indoor Golf</span>
              </span>
            </Link>
            <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-white/65">{brand.seoDescription || brand.tagline}</p>

            <ul className="mt-7 flex flex-wrap gap-2.5">
              {socials.map(([k, url]) => {
                const { label, Icon } = SOCIAL[k];
                return (
                  <li key={k}>
                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${brand.name} on ${label}`} title={label} className={circleBtn}>
                      <Icon className="h-[18px] w-[18px]" />
                    </a>
                  </li>
                );
              })}
              {/* no social links set yet → quick-contact circles so the row is never empty */}
              {socials.length === 0 && (
                <>
                  {wa && (
                    <li>
                      <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp" className={circleBtn}>
                        <WhatsApp className="h-[18px] w-[18px]" />
                      </a>
                    </li>
                  )}
                  {ci.phoneHref && (
                    <li>
                      <a href={ci.phoneHref} aria-label={`Call ${ci.phone}`} title="Call us" className={circleBtn}>
                        <Phone className="h-[18px] w-[18px]" />
                      </a>
                    </li>
                  )}
                  {ci.emailHref && (
                    <li>
                      <a href={ci.emailHref} aria-label={`Email ${ci.email}`} title="Email us" className={circleBtn}>
                        <Mail className="h-[18px] w-[18px]" />
                      </a>
                    </li>
                  )}
                  {ci.mapHref && (
                    <li>
                      <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" aria-label="Directions" title="Directions" className={circleBtn}>
                        <MapPin className="h-[18px] w-[18px]" />
                      </a>
                    </li>
                  )}
                </>
              )}
            </ul>
          </div>

          {/* 2 · Quick links */}
          <nav aria-label="Footer">
            <ColumnTitle>Quick Links</ColumnTitle>
            <ul className="space-y-3.5">
              {[
                { href: "/", label: "Home" },
                { href: "/games/", label: "Simulator Rooms" },
                { href: "/memberships/", label: "Memberships" },
                { href: "/lessons/", label: "Lessons" },
                { href: "/#visit", label: "Contact" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkCls}>
                    {linkDot}
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => openBooking()} className={`${linkBase} font-semibold text-gold hover:text-champagne`}>
                  {linkDot}
                  {brand.ctaLabel || "Book Now"}
                </button>
              </li>
            </ul>
          </nav>

          {/* 3 · Opening hours */}
          <div>
            <ColumnTitle>Opening Hours</ColumnTitle>
            <ul className="space-y-3">
              {groupHours(hours.days).map((g) => (
                <li key={g.label} className="flex items-start gap-3 text-[15px]">
                  <Clock className="mt-[3px] h-4 w-4 shrink-0 text-gold" />
                  <span className="flex flex-1 flex-wrap justify-between gap-x-4 gap-y-0.5">
                    <span className="text-white/60">{g.label}</span>
                    <span className="font-medium text-white/90 tabular-nums">{g.hours}</span>
                  </span>
                </li>
              ))}
            </ul>
            {hours.note && <p className="mt-4 text-[13px] leading-relaxed text-white/50">{hours.note}</p>}
          </div>

          {/* 4 · Contact */}
          <div>
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="space-y-6">
              {contactItems.map(({ Icon, label, value, href, external }) => (
                <li key={label} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.06] text-gold ring-1 ring-white/10">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block text-[14px] font-bold text-paper">{label}</span>
                    {href ? (
                      <a
                        href={href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="mt-1 block text-[15px] break-words text-white/70 transition-colors hover:text-gold"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="mt-1 block text-[15px] break-words text-white/70">{value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* bottom bar */}
        <div className="border-t border-white/10 py-7">
          <p className="text-center text-[13px] text-white/50">
            Copyright © {brand.name} {year} All Rights Reserved
          </p>
        </div>
      </div>
    </footer>
  );
}
