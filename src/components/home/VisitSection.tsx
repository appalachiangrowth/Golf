"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import Button from "@/components/ui/Button";
import { ChevronDown, Clock, Mail, MapPin, Phone, WhatsApp } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { DAY_SHORT, rangeLabel } from "@/lib/hours";
import { cn } from "@/lib/format";
import { whatsappBookingUrl } from "@/services/loungeStorage";

/** FAQ accordion + "Visit us" card (address, hours, contact) — all edited in the Admin Panel. */
export default function VisitSection() {
  const { content, contactInfo: ci } = useSite();
  const { openBooking } = useLounge();
  const { faq, contact, hours, brand } = content;
  const [open, setOpen] = useState<number | null>(0);
  const today = new Date().getDay();
  const wa = whatsappBookingUrl(contact.whatsappNumber);
  const week = [1, 2, 3, 4, 5, 6, 0].map((d) => hours.days.find((x) => x.day === d)).filter(Boolean) as typeof hours.days;
  // consecutive days with identical hours share one row ("Mon – Fri  10 AM – 11 PM")
  const groups: { label: string; hours: string; closed: boolean; days: number[] }[] = [];
  for (const d of week) {
    const h = rangeLabel(d);
    const last = groups[groups.length - 1];
    if (last && last.hours === h) last.days.push(d.day);
    else groups.push({ label: "", hours: h, closed: d.closed, days: [d.day] });
  }
  for (const g of groups) {
    const a = DAY_SHORT[g.days[0]], b = DAY_SHORT[g.days[g.days.length - 1]];
    g.label = g.days.length === 1 ? a : g.days.length === 7 ? "Every day" : `${a} – ${b}`;
  }

  return (
    <section id="visit" className="relative z-[2] scroll-mt-20 border-t border-line bg-paper py-24 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 sm:px-8 lg:grid-cols-12 lg:items-stretch lg:gap-16">
        {faq.items.length > 0 && (
          <Reveal className="lg:col-span-7">
            <p className="flex items-center gap-4 text-xs font-semibold tracking-[0.24em] text-forest uppercase">
              <span className="h-[2px] w-10 rounded-full bg-forest" />
              Good to know
            </p>
            <h2 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-[-0.03em] text-forest sm:text-[42px]">{faq.title}</h2>
            <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-ivory/60">
              {faq.items.map((item, i) => {
                const isOpen = open === i;
                return (
                  <div key={`${item.q}-${i}`}>
                    <button
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left outline-none focus-visible:bg-mist"
                    >
                      <span className="text-[16px] font-semibold text-ink">{item.q}</span>
                      <ChevronDown className={cn("h-5 w-5 shrink-0 text-forest transition-transform duration-300", isOpen && "rotate-180")} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <p className="px-6 pb-6 text-[15px] leading-relaxed whitespace-pre-line text-body">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Reveal>
        )}

        <Reveal delay={0.08} className={faq.items.length > 0 ? "lg:col-span-5" : "lg:col-span-6 lg:col-start-4"}>
          {/* stretches to the height of the FAQ column on desktop, so both end together */}
          <div className="flex h-full flex-col overflow-hidden rounded-[28px] bg-forest text-paper shadow-[0_30px_60px_-30px_rgb(10_94_15/0.55)]">
            <div className="px-7 pt-6 pb-5">
              <p className="text-[11px] font-semibold tracking-[0.24em] text-white/90 uppercase">Visit {brand.name}</p>
              <h3 className="display mt-1.5 text-2xl">Plan your visit</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/90">
                {ci.address && (
                  <li className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/90" />
                    <span>
                      {ci.addressLine}
                      <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" className="ml-2 text-[13px] whitespace-nowrap text-white underline underline-offset-4 hover:text-white/90">
                        Directions
                      </a>
                    </span>
                  </li>
                )}
                {ci.phone && (
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-white/90" />
                    {ci.phoneHref ? (
                      <a href={ci.phoneHref} className="hover:text-paper">
                        {ci.phone}
                      </a>
                    ) : (
                      <span>{ci.phone}</span>
                    )}
                  </li>
                )}
                {ci.email && (
                  <li className="flex gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-white/90" />
                    <a href={ci.emailHref} className="break-all hover:text-paper">
                      {ci.email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
            <div className="flex-1 border-t border-white/10 bg-white/[0.04] px-7 py-4">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-white/90 uppercase">
                <Clock className="h-3.5 w-3.5" /> Opening hours
              </p>
              <dl className="mt-2.5 space-y-0.5 text-sm">
                {groups.map((g) => {
                  const isToday = g.days.includes(today);
                  return (
                    <div key={g.days.join("-")} className={cn("flex items-center justify-between gap-4 rounded-md px-2 py-1", isToday && "bg-white/10")}>
                      <dt className={cn("flex items-center gap-2", isToday ? "font-semibold text-paper" : "text-white/90")}>
                        {g.label}
                        {isToday && <span className="rounded-full bg-white px-1.5 py-px text-[10px] font-bold tracking-wide text-forest uppercase">Today</span>}
                      </dt>
                      <dd className={cn("tabular-nums", g.closed ? "text-white/90" : "text-white/90")}>{g.hours}</dd>
                    </div>
                  );
                })}
              </dl>
              {hours.note && <p className="mt-2 text-xs text-white/90">{hours.note}</p>}
            </div>
            <div className="flex flex-col gap-2.5 px-7 py-5 sm:flex-row">
              <Button variant="light" className="flex-1" onClick={() => openBooking()}>
                {brand.ctaLabel}
              </Button>
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-sm font-medium text-paper transition hover:bg-white/10"
                >
                  <WhatsApp className="h-4 w-4 text-white/90" /> WhatsApp
                </a>
              )}
              {!wa && ci.phoneHref && (
                <a
                  href={ci.phoneHref}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-sm font-medium text-paper transition hover:bg-white/10"
                >
                  <Phone className="h-4 w-4 text-white/90" /> Call us
                </a>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
