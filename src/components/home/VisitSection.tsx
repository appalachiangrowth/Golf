"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import {
  Calendar,
  ChevronDown,
  Clock,
  Crown,
  GolfClub,
  Mail,
  MapPin,
  Message,
  Phone,
  Target,
  Ticket,
  Users,
  WhatsApp,
} from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { DAY_SHORT, rangeLabel } from "@/lib/hours";
import { cn } from "@/lib/format";
import { whatsappBookingUrl } from "@/services/loungeStorage";

type IconC = (p: React.SVGProps<SVGSVGElement>) => React.ReactElement;

/** Picks an icon from the question's wording — works for FAQs added later in the Admin Panel too. */
const FAQ_ICONS: [RegExp, IconC][] = [
  [/whats\s?app|message|text/i, WhatsApp],
  [/club|equipment|rent/i, GolfClub],
  [/people|players?|group|guests?|party|room size|how many/i, Users],
  [/cancel|refund|policy|reschedul|book|reserv/i, Calendar],
  [/hour|open|close|time|late|early/i, Clock],
  [/price|cost|pay|fee|\$|rate/i, Ticket],
  [/member/i, Crown],
  [/lesson|coach|learn|teach|beginner/i, Target],
];
const faqIcon = (q: string): IconC => FAQ_ICONS.find(([re]) => re.test(q))?.[1] ?? Message;

/** FAQ pill accordion + "Plan your visit" card (address, hours, contact) — all edited in the Admin Panel. */
export default function VisitSection() {
  const { content, contactInfo: ci } = useSite();
  const { openBooking } = useLounge();
  const { faq, contact, hours, brand } = content;
  const [open, setOpen] = useState<number | null>(0);
  const today = new Date().getDay();
  const wa = whatsappBookingUrl(contact.whatsappNumber);

  // consecutive days with identical hours share one row ("Mon – Fri: 10 AM – 11 PM")
  const week = [1, 2, 3, 4, 5, 6, 0].map((d) => hours.days.find((x) => x.day === d)).filter(Boolean) as typeof hours.days;
  const groups: { label: string; hours: string; closed: boolean; days: number[] }[] = [];
  for (const d of week) {
    const h = rangeLabel(d);
    const last = groups[groups.length - 1];
    if (last && last.hours === h) last.days.push(d.day);
    else groups.push({ label: "", hours: h, closed: d.closed, days: [d.day] });
  }
  for (const g of groups) {
    const a = DAY_SHORT[g.days[0]], b = DAY_SHORT[g.days[g.days.length - 1]];
    g.label = g.days.length === 1 ? a : `${a} – ${b}`;
  }

  return (
    <section id="visit" className="relative z-[2] scroll-mt-20 overflow-hidden border-t border-line bg-paper py-20 lg:py-24">
      {/* soft fairway curves along the bottom */}
      <svg aria-hidden viewBox="0 0 1440 160" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full">
        <path d="M0 100 C240 40 480 40 720 90 C960 140 1200 120 1440 70 L1440 160 L0 160Z" fill="#0E7C14" fillOpacity="0.05" />
        <path d="M0 130 C300 90 560 110 820 135 C1060 158 1280 140 1440 115 L1440 160 L0 160Z" fill="#0E7C14" fillOpacity="0.06" />
      </svg>

      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 sm:px-8 lg:grid-cols-12 lg:items-stretch lg:gap-14">
        {faq.items.length > 0 && (
          <Reveal className="lg:col-span-7">
            <p className="flex items-center gap-4 text-xs font-semibold tracking-[0.24em] text-forest uppercase">
              <span className="h-[2px] w-10 rounded-full bg-forest" />
              Good to know
            </p>
            <h2 className="display mt-4 max-w-md text-[34px] leading-[1.05] text-ink sm:text-[44px]">{faq.title}</h2>

            <ul className="mt-8 space-y-3">
              {faq.items.map((item, i) => {
                const isOpen = open === i;
                const Icon = faqIcon(item.q);
                return (
                  <Reveal
                    as="li"
                    key={`${item.q}-${i}`}
                    delay={Math.min(i, 6) * 0.06}
                    y={18}
                  >
                  <div
                    className={cn(
                      "group overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow,transform] duration-300 ease-out hover:-translate-y-0.5",
                      isOpen ? "border-forest/30 shadow-[0_14px_30px_-18px_rgb(14_124_20/0.45)]" : "border-gray-100 shadow-sm hover:border-forest/45 hover:shadow-[0_14px_30px_-18px_rgb(14_124_20/0.4)]",
                    )}
                  >
                    <button
                      onClick={() => setOpen(isOpen ? null : i)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 px-4 py-3.5 text-left outline-none focus-visible:bg-tint/40 sm:px-5"
                    >
                      <span
                        className={cn(
                          "grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-300",
                          isOpen ? "bg-forest text-white" : "bg-tint text-forest",
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <span className="flex-1 text-[15.5px] font-semibold text-ink">{item.q}</span>
                      <span
                        className={cn(
                          "grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all duration-300",
                          isOpen ? "rotate-180 bg-forest text-white" : "bg-mist text-forest",
                        )}
                      >
                        <ChevronDown className="h-4 w-4" strokeWidth={2.2} />
                      </span>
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
                          <p className="pr-6 pb-4 pl-[76px] text-[14.5px] leading-relaxed whitespace-pre-line text-body sm:pl-[80px]">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  </Reveal>
                );
              })}
            </ul>
          </Reveal>
        )}

        <Reveal delay={0.08} className={faq.items.length > 0 ? "lg:col-span-5" : "lg:col-span-6 lg:col-start-4"}>
          {/* stretches to the height of the FAQ column on desktop, so both end together */}
          <div className="relative flex h-full flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-forest via-forest to-forest-soft text-white shadow-[0_30px_60px_-30px_rgb(10_94_15/0.7)]">
            {/* soft light + fairway swoosh decoration */}
            <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.16)_0%,transparent_65%)]" />
            <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full">
              <path d="M0 80 C120 40 260 50 400 20 L400 120 L0 120Z" fill="#ffffff" fillOpacity="0.05" />
              <path d="M0 105 C140 75 280 90 400 60 L400 120 L0 120Z" fill="#ffffff" fillOpacity="0.05" />
            </svg>

            <div className="relative flex flex-1 flex-col px-7 pt-8 pb-7 sm:px-8">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] text-white uppercase">
                <MapPin className="h-4 w-4" /> Visit {brand.name}
              </p>
              <h3 className="display mt-3 text-[30px] leading-tight">Plan Your Visit</h3>
              <span aria-hidden className="mt-2.5 block h-[3px] w-14 rounded-full bg-white/85" />

              <ul className="mt-6 space-y-3.5 text-[15px] text-white">
                {ci.address && (
                  <li className="flex items-start gap-3.5">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                      {ci.addressLine}
                      <a
                        href={ci.mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-[13px] font-semibold whitespace-nowrap text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
                      >
                        Directions
                      </a>
                    </span>
                  </li>
                )}
                {ci.phone && (
                  <li className="flex items-center gap-3.5">
                    <Phone className="h-5 w-5 shrink-0" />
                    {ci.phoneHref ? (
                      <a href={ci.phoneHref} className="hover:underline hover:underline-offset-4">
                        {ci.phone}
                      </a>
                    ) : (
                      <span>{ci.phone}</span>
                    )}
                  </li>
                )}
                {ci.email && (
                  <li className="flex items-center gap-3.5">
                    <Mail className="h-5 w-5 shrink-0" />
                    <a href={ci.emailHref} className="break-all hover:underline hover:underline-offset-4">
                      {ci.email}
                    </a>
                  </li>
                )}
              </ul>

              <div className="mt-6 border-t border-white/20 pt-5">
                <div className="flex items-start gap-3.5">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[16px] font-bold">Opening Hours</p>
                    <dl className="mt-1.5 space-y-1 text-[14.5px]">
                      {groups.map((g) => {
                        const isToday = g.days.includes(today);
                        return (
                          <div key={g.days.join("-")} className="flex flex-wrap items-center gap-x-2">
                            <dt className={cn("font-semibold", g.days.length === 7 && "sr-only")}>{g.days.length === 7 ? "Every day" : `${g.label}:`}</dt>
                            <dd className={g.closed ? "text-white/90" : "text-white"}>{g.days.length === 7 ? `Mon – Sun: ${g.hours}` : g.hours}</dd>
                            {isToday && (
                              <span className="rounded-full bg-white px-1.5 py-px text-[10px] font-bold tracking-wide text-forest uppercase">Today</span>
                            )}
                          </div>
                        );
                      })}
                    </dl>
                    {hours.note && <p className="mt-1.5 text-[12.5px] text-white/90">{hours.note}</p>}
                  </div>
                </div>
              </div>

              {/* actions pinned to the bottom of the card */}
              <div className="mt-auto flex flex-col gap-3 pt-7 sm:flex-row">
                <button
                  type="button"
                  onClick={() => openBooking()}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-full bg-white px-5 text-[15px] font-bold text-forest shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] transition-all duration-300 outline-none hover:-translate-y-0.5 hover:bg-tint focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-forest"
                >
                  <Calendar className="h-[18px] w-[18px]" />
                  {brand.ctaLabel || "Book Activity"}
                </button>
                {ci.phoneHref ? (
                  <a
                    href={ci.phoneHref}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-full border-2 border-white/85 px-5 text-[15px] font-bold text-white transition-colors duration-300 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <Phone className="h-[18px] w-[18px]" /> Call Us
                  </a>
                ) : (
                  wa && (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-full border-2 border-white/85 px-5 text-[15px] font-bold text-white transition-colors duration-300 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/70"
                    >
                      <WhatsApp className="h-[18px] w-[18px]" /> WhatsApp
                    </a>
                  )
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
