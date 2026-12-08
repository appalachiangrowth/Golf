"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { Swoosh } from "@/components/ui/Decor";
import { PHOTOS } from "@/data/media";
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

  const limeBtn =
    "press inline-flex h-[52px] w-full items-center whitespace-nowrap sm:w-auto sm:flex-1 justify-center gap-2.5 rounded-full px-5 text-[16px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#B6F07A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A4D0E]";

  return (
    <section id="visit" className="relative z-[2] scroll-mt-20 overflow-hidden border-t border-line bg-paper py-20 lg:py-24">
      {/* soft fairway hills along the bottom */}
      <svg aria-hidden viewBox="0 0 1440 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full">
        <path d="M0 90C180 40 380 60 560 120C700 165 820 190 900 200H0Z" fill="#13961B" fillOpacity="0.10" />
        <path d="M0 140C220 105 420 130 640 175C700 188 740 196 780 200H0Z" fill="#13961B" fillOpacity="0.10" />
        <path d="M600 200C860 150 1140 150 1440 120V200Z" fill="#13961B" fillOpacity="0.05" />
      </svg>

      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        {faq.items.length > 0 && (
          <div className="lg:col-span-6">
            <Reveal>
              <p className="flex items-center gap-4 text-[13px] font-semibold tracking-[0.26em] text-forest uppercase">
                <span className="h-[2px] w-12 rounded-full bg-forest/80" />
                Good to know
              </p>
              <h2 className="mt-4 max-w-md text-[38px] leading-[1.02] font-extrabold tracking-[-0.035em] text-[#0B3B10] sm:text-[50px]">{faq.title}</h2>
            </Reveal>

            <ul className="mt-9 space-y-3.5">
              {faq.items.map((item, i) => {
                const isOpen = open === i;
                const Icon = faqIcon(item.q);
                return (
                  <Reveal as="li" key={`${item.q}-${i}`} delay={Math.min(i, 6) * 0.06} y={18}>
                    <div
                      className={cn(
                        "group overflow-hidden border bg-white transition-[border-color,box-shadow,border-radius,translate] duration-300 ease-out hover:-translate-y-0.5",
                        isOpen
                          ? "rounded-[30px] border-forest/30 shadow-[0_18px_36px_-20px_rgb(14_124_20/0.45)]"
                          : "rounded-[40px] border-black/[0.04] shadow-[0_10px_28px_-16px_rgb(17_24_39/0.22)] hover:border-forest/40 hover:shadow-[0_16px_34px_-18px_rgb(14_124_20/0.42)]",
                      )}
                    >
                      <button
                        onClick={() => setOpen(isOpen ? null : i)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-4 py-3 pr-6 pl-3.5 text-left outline-none focus-visible:bg-tint/40 sm:gap-5"
                      >
                        <span
                          className={cn(
                            "grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[18px] transition-all duration-300 group-hover:scale-105",
                            isOpen
                              ? "bg-gradient-to-br from-emerald to-forest text-white shadow-[0_8px_18px_-8px_rgb(14_124_20/0.7)]"
                              : "bg-gradient-to-br from-tint to-[#d9efdb] text-forest",
                          )}
                        >
                          <Icon className="h-6 w-6" strokeWidth={1.9} />
                        </span>
                        <span className="flex-1 text-[16px] font-bold tracking-[-0.01em] text-ink sm:text-[17px]">{item.q}</span>
                        <ChevronDown
                          className={cn("h-5 w-5 shrink-0 text-ink/80 transition-transform duration-300", isOpen && "rotate-180 text-forest")}
                          strokeWidth={2.2}
                        />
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
                            <p className="pr-7 pb-5 pl-[84px] text-[15px] leading-relaxed whitespace-pre-line text-body sm:pl-[90px]">{item.a}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        )}

        <Reveal delay={0.08} className={faq.items.length > 0 ? "lg:col-span-6" : "lg:col-span-8 lg:col-start-3"}>
          <div className="group/card relative isolate overflow-hidden rounded-[36px] bg-[#0A4D0E] text-white shadow-[0_34px_70px_-34px_rgb(10_77_14/0.75)]">
            {/* golf course photo — shows through on the right */}
            <Photo
              photo={PHOTOS.courseGreen}
              className="!absolute inset-0 -z-20 transition-transform duration-[1200ms] ease-out group-hover/card:scale-[1.03]"
              sizes="(min-width: 1024px) 640px, 100vw"
              width={1400}
            />
            {/* deep green wash: solid behind the text, fading out toward the photo */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0A4D0E_0%,#0A4D0E_36%,rgb(10_77_14/0.85)_52%,rgb(10_77_14/0.25)_72%,transparent_90%)] max-sm:bg-[linear-gradient(180deg,rgb(10_77_14/0.92),rgb(10_77_14/0.96))]"
            />
            <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/4 bg-gradient-to-t from-[#0A4D0E]/50 to-transparent" />

            <div className="relative px-7 pt-9 pb-8 sm:max-w-[80%] sm:px-10 sm:pt-11 sm:pb-10">
              <p className="flex items-center gap-2.5 text-[12.5px] font-bold tracking-[0.24em] text-[#9BE36A] uppercase">
                <MapPin className="h-5 w-5" strokeWidth={2.2} /> Visit {brand.name}
              </p>
              <h3 className="mt-4 text-[38px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[46px]">Plan Your Visit</h3>
              <Swoosh className="mt-1.5 h-3 w-56" color="#7ED957" />

              <ul className="mt-7 space-y-4 text-[16px] text-white">
                {ci.address && (
                  <li className="flex items-start gap-4">
                    <MapPin className="mt-0.5 h-[22px] w-[22px] shrink-0 text-[#9BE36A]" strokeWidth={2} />
                    <span>
                      {ci.addressLine}
                      <a
                        href={ci.mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-underline ml-2 text-[13.5px] font-semibold whitespace-nowrap text-[#B6F07A]"
                      >
                        Directions
                      </a>
                    </span>
                  </li>
                )}
                {ci.phone && (
                  <li className="flex items-center gap-4">
                    <Phone className="h-[22px] w-[22px] shrink-0 text-[#9BE36A]" strokeWidth={2} />
                    {ci.phoneHref ? (
                      <a href={ci.phoneHref} className="link-underline">
                        {ci.phone}
                      </a>
                    ) : (
                      <span>{ci.phone}</span>
                    )}
                  </li>
                )}
                {ci.email && (
                  <li className="flex items-center gap-4">
                    <Mail className="h-[22px] w-[22px] shrink-0 text-[#9BE36A]" strokeWidth={2} />
                    <a href={ci.emailHref} className="link-underline break-all">
                      {ci.email}
                    </a>
                  </li>
                )}
              </ul>

              <div className="mt-7 border-t border-white/25 pt-6">
                <div className="flex items-start gap-4">
                  <Calendar className="mt-0.5 h-[26px] w-[26px] shrink-0 text-[#9BE36A]" strokeWidth={2} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[19px] font-bold">Opening Hours</p>
                    <dl className="mt-1.5 space-y-1 text-[15.5px]">
                      {groups.map((g) => {
                        const isToday = g.days.includes(today);
                        return (
                          <div key={g.days.join("-")} className="flex flex-wrap items-center gap-x-2">
                            <dt className={cn("font-semibold", g.days.length === 7 && "sr-only")}>{g.days.length === 7 ? "Every day" : `${g.label}:`}</dt>
                            <dd className="text-white">{g.days.length === 7 ? `Mon – Sun: ${g.hours}` : g.hours}</dd>
                            {isToday && (
                              <span className="rounded-full bg-[#9BE36A] px-1.5 py-px text-[10px] font-bold tracking-wide text-[#0A4D0E] uppercase">Today</span>
                            )}
                          </div>
                        );
                      })}
                    </dl>
                    {hours.note && <p className="mt-1.5 text-[13px] text-white/90">{hours.note}</p>}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:pr-2">
                <button
                  type="button"
                  onClick={() => openBooking()}
                  className={cn(
                    limeBtn,
                    "bg-gradient-to-b from-[#B6F07A] to-[#7ED957] text-[#0A3D0C] shadow-[0_12px_28px_-12px_rgb(126_217_87/0.75)] hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgb(126_217_87/0.9)]",
                  )}
                >
                  <Calendar className="h-5 w-5" strokeWidth={2} />
                  {brand.ctaLabel || "Book Activity"}
                </button>
                {ci.phoneHref ? (
                  <a href={ci.phoneHref} className={cn(limeBtn, "border-2 border-[#9BE36A] text-white hover:-translate-y-0.5 hover:bg-white/10")}>
                    <Phone className="h-5 w-5 text-[#9BE36A]" strokeWidth={2} /> Call Us
                  </a>
                ) : (
                  wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className={cn(limeBtn, "border-2 border-[#9BE36A] text-white hover:-translate-y-0.5 hover:bg-white/10")}>
                      <WhatsApp className="h-5 w-5 text-[#9BE36A]" /> WhatsApp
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
