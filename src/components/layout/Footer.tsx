"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SVGProps } from "react";
import { Clock, Mail, MapPin, Phone, WhatsApp } from "@/components/ui/Icons";
import BrandLogo from "@/components/ui/BrandLogo";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { groupHours } from "@/lib/hours";
import { LEGAL_DOCS } from "@/data/legal";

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

/** Column heading with a short white underline bar. */
function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3.5">
      <h3 className="text-[15px] font-bold tracking-[-0.01em] text-paper">{children}</h3>
      <span aria-hidden className="mt-2 block h-[3px] w-8 rounded-full bg-white/80" />
    </div>
  );
}

const circleBtn =
  "grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/[0.04] text-white transition-[background-color,border-color,color,transform] duration-300 hover:-translate-y-0.5 hover:border-white active:scale-95 hover:bg-white hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

const linkBase = "group inline-flex items-center gap-2 text-[14px] transition-colors duration-300";
const linkCls = `${linkBase} text-white/90 hover:text-paper`;
const linkDot = <span aria-hidden className="h-1 w-1 rounded-full bg-white/50 transition-colors group-hover:bg-white" />;

export default function Footer() {
  const { openBooking } = useLounge();
  const { content, contactInfo: ci } = useSite();
  const pathname = usePathname() ?? "/";
  // The Admin Panel is a workspace — no marketing footer there
  if (pathname.startsWith("/admin")) return null;

  const { brand, contact, hours } = content;
  const socials = Object.entries(contact.socials).filter(([k, url]) => !!url && SOCIAL[k]);
  const wa = contact.whatsappNumber?.replace(/\D/g, "");
  // shows 2027 now, then moves forward by itself each new year
  const year = Math.max(2027, new Date().getFullYear());

  const contactItems = [
    ci.phone && { Icon: Phone, label: "Phone", value: ci.phone, href: ci.phoneHref || undefined },
    ci.email && { Icon: Mail, label: "Email", value: ci.email, href: ci.emailHref || undefined },
    ci.address && { Icon: MapPin, label: "Address", value: ci.addressLine, href: ci.mapHref || undefined, external: true },
  ].filter(Boolean) as { Icon: typeof Phone; label: string; value: string; href?: string; external?: boolean }[];

  return (
    <footer className="relative mt-20 overflow-hidden bg-forest text-paper">
      {/* soft light glow */}
      <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.10)_0%,transparent_65%)]" />

      <div className="relative z-[2] mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid gap-x-8 gap-y-8 pt-10 pb-7 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-12">
          {/* 1 · Brand & socials */}
          <div>
            {/* official logo on a crisp white badge so the dark-green lettering stays sharp on the green footer */}
            <Link
              href="/"
              aria-label={`${brand.name} home`}
              className="inline-flex rounded-xl bg-white px-3 py-1.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <BrandLogo alt={brand.name} className="h-12" />
            </Link>
            <p className="mt-3 line-clamp-3 max-w-xs text-[13px] leading-snug text-white/90">{brand.seoDescription || brand.tagline}</p>

            <ul className="mt-3.5 flex flex-wrap gap-2">
              {socials.map(([k, url]) => {
                const { label, Icon } = SOCIAL[k];
                return (
                  <li key={k}>
                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${brand.name} on ${label}`} title={label} className={circleBtn}>
                      <Icon className="h-[15px] w-[15px]" />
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
                        <WhatsApp className="h-[15px] w-[15px]" />
                      </a>
                    </li>
                  )}
                  {ci.phoneHref && (
                    <li>
                      <a href={ci.phoneHref} aria-label={`Call ${ci.phone}`} title="Call us" className={circleBtn}>
                        <Phone className="h-[15px] w-[15px]" />
                      </a>
                    </li>
                  )}
                  {ci.emailHref && (
                    <li>
                      <a href={ci.emailHref} aria-label={`Email ${ci.email}`} title="Email us" className={circleBtn}>
                        <Mail className="h-[15px] w-[15px]" />
                      </a>
                    </li>
                  )}
                  {ci.mapHref && (
                    <li>
                      <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" aria-label="Directions" title="Directions" className={circleBtn}>
                        <MapPin className="h-[15px] w-[15px]" />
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
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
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
                    <span className="link-underline">{l.label}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => openBooking()} className={`${linkBase} font-semibold text-white hover:text-white/90`}>
                  {linkDot}
                  <span className="link-underline">{brand.ctaLabel || "Book Now"}</span>
                </button>
              </li>
            </ul>
          </nav>

          {/* 3 · Opening hours */}
          <div>
            <ColumnTitle>Opening Hours</ColumnTitle>
            <ul className="space-y-1.5">
              {groupHours(hours.days).map((g) => (
                <li key={g.label} className="flex items-start gap-2.5 text-[14px]">
                  <Clock className="mt-[3px] h-3.5 w-3.5 shrink-0 text-white" />
                  <span className="flex flex-1 flex-wrap justify-between gap-x-4 gap-y-0.5">
                    <span className="text-white/90">{g.label}</span>
                    <span className="font-medium text-white/90 tabular-nums">{g.hours}</span>
                  </span>
                </li>
              ))}
            </ul>
            {hours.note && <p className="mt-2 text-[12.5px] leading-relaxed text-white/90">{hours.note}</p>}
          </div>

          {/* 4 · Contact */}
          <div>
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="space-y-2.5">
              {contactItems.map(({ Icon, label, value, href, external }) => (
                <li key={label} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.08] text-white ring-1 ring-white/15">
                    <Icon className="h-[15px] w-[15px]" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[11.5px] font-bold tracking-wide text-white uppercase">{label}</span>
                    {href ? (
                      <a
                        href={href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="block text-[14px] break-words text-white/90 transition-colors hover:text-white"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="block text-[14px] break-words text-white/90">{value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* bottom bar */}
        <div className="border-t border-white/15 py-3.5">
          <nav aria-label="Legal" className="mb-2.5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px]">
            {LEGAL_DOCS.map((d) => (
              <Link key={d.href} href={d.href} className="link-underline text-white/90 hover:text-white">
                {d.title}
              </Link>
            ))}
          </nav>
          <p className="text-center text-[12.5px] text-white/90">
            Copyright © {brand.name} {year} All Rights Reserved
          </p>
          <p className="mt-1 text-center text-[12px] text-white/90">
            Powered by{" "}
            <a
              href="https://appalachiangrowthsolutions.com"
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline font-semibold text-white"
            >
              Appalachian Growth Solutions
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
