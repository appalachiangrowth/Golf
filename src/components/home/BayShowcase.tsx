"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Check, Sofa, Users } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { PHOTOS, type PhotoDef } from "@/data/media";
import { cn, currency } from "@/lib/format";
import type { BayId } from "@/types/lounge";

const ease = [0.22, 1, 0.36, 1] as const;

/** Clearly-indoor, high-resolution simulator shots for this section (free under the Unsplash License). */
const SHOWCASE_PHOTOS: PhotoDef[] = [
  // unsplash.com/photos/d9GBX1a9dQ4: indoor golf room with a course on the big screen
  { ...PHOTOS.homeHero, position: "72% center" },
  // unsplash.com/photos/ALIMs7YpmkI: golfer practising a swing indoors on a mat
  { id: "photo-1762951359246-04032fbbbf55", alt: "Golfer practising indoors on a hitting mat", position: "68% center" },
  // unsplash.com/photos/V04Gm2rxfEw: indoor chipping setup with a launch monitor beside the mat
  { id: "photo-1763114696334-6efac2769d6b", alt: "Indoor practice mat with a launch monitor beside the ball", position: "65% center" },
];


/** Home: full-bleed indoor simulator backdrop with frosted glassmorphism room selector. */
export default function BayShowcase({ onBook }: { onBook: (room: BayId) => void }) {
  const reduce = useReducedMotion();
  const { bays: BAYS, content, clubRentalText } = useSite();
  // venue wording, edited in Admin → Games & Booking / FAQ & Policies
  const TERMS = [content.games.extraTime, clubRentalText, content.policies.cancellation, ...content.policies.additional].filter(Boolean);
  const [activeId, setActiveId] = useState<BayId>(BAYS[0]?.id ?? "");
  const activeIndex = Math.max(0, BAYS.findIndex((b) => b.id === activeId));
  const room = BAYS[activeIndex];
  if (!room) return null;
  const highlights = room.features.filter((f) => f !== content.games.extraTime);
  const photo: PhotoDef = { ...SHOWCASE_PHOTOS[activeIndex % SHOWCASE_PHOTOS.length], src: room.imageUrl };

  return (
    <section
      aria-labelledby="simulator-rooms-heading"
      className="relative z-[3] flex flex-col justify-between overflow-hidden bg-[#0A2A1F] text-white"
    >
      {/* full-bleed simulator room photography */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence initial={false}>
          <motion.div
            key={room.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: reduce ? 1 : 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease }}
          >
            <Photo
              photo={photo}
              className="h-full w-full"
              sizes="100vw"
              width={2400}
            />
          </motion.div>
        </AnimatePresence>

        {/* deep-forest directional scrims (oklab-interpolated with fallback) so left glass stack stays crisp while simulator screen shines on the right */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg var(--in-oklab), rgb(10 42 31 / 0.90) 0%, rgb(15 61 46 / 0.72) 42%, rgb(15 61 46 / 0.28) 72%, rgb(10 42 31 / 0.14) 100%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg var(--in-oklab), rgb(10 42 31 / 0.58) 0%, transparent 24%, transparent 72%, rgb(10 42 31 / 0.88) 100%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgb(197_160_89/0.14)_0%,transparent_70%)]"
        />
      </div>

      {/* main content */}
      <div className="relative z-[2] mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-12 sm:px-8 sm:py-14 lg:py-16">
        <div className="grid w-full items-end gap-8 lg:grid-cols-12">
          {/* left column: heading + stacked glassmorphism room pills + primary CTA */}
          <div className="lg:col-span-6 xl:col-span-5">
            <Reveal>
              <h2
                id="simulator-rooms-heading"
                className="text-[31px] leading-[1.06] font-extrabold tracking-[-0.035em] text-balance [text-shadow:0_2px_20px_rgb(0_0_0/0.45)] sm:text-[40px] lg:text-[44px]"
              >
                <span className="block text-white">Choose Your</span>
                <span className="block text-[#C5A059]">Simulator Room</span>
              </h2>
            </Reveal>

            {/* stacked glassmorphism room pills */}
            <Reveal delay={0.06} className="mt-6">
              <div
                role="tablist"
                aria-label="Simulator rooms"
                className="flex max-w-[420px] flex-col gap-3"
              >
                {BAYS.map((b) => {
                  const active = b.id === activeId;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveId(b.id)}
                      onMouseEnter={() => setActiveId(b.id)}
                      className={cn(
                        "group relative flex w-full items-center justify-between gap-3.5 rounded-full border px-4.5 py-3 text-left transition-all duration-300 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#C5A059]",
                        active
                          ? "border-[#C5A059]/75 bg-white/[0.22] shadow-[inset_0_1px_0_rgb(255_255_255/0.38),0_18px_40px_-14px_rgb(0_0_0/0.55),0_0_0_1px_rgb(197_160_89/0.25)] backdrop-blur-xl"
                          : "border-white/20 bg-white/[0.10] shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_24px_-12px_rgb(0_0_0/0.4)] backdrop-blur-md hover:border-white/40 hover:bg-white/[0.16]",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                            active
                              ? "border-[#C5A059]/50 bg-[#C5A059]/20 text-[#C5A059]"
                              : "border-white/20 bg-white/10 text-white/85 group-hover:text-white",
                          )}
                        >
                          <Sofa className="h-[17px] w-[17px]" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[16px] font-bold tracking-[-0.015em] text-white sm:text-[17px]">
                            {b.shortName}
                          </span>
                          <span className="block text-[12px] font-medium text-white/70">
                            {b.capacity}
                          </span>
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-3.5 pr-1">
                        <span aria-hidden className="h-6.5 w-px bg-white/20" />
                        <span className="text-right tabular-nums">
                          <span className="text-[18.5px] font-extrabold tracking-[-0.025em] text-white sm:text-[20px]">
                            {currency(b.hourlyRate)}
                          </span>
                          <span className="ml-0.5 text-[12px] font-medium text-white/75">/hr</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* primary CTA + secondary compare link */}
              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onBook(room.id)}
                  className="group/btn inline-flex items-center gap-2 rounded-full bg-[#C5A059] px-6.5 py-3 text-[14.5px] font-bold text-[#0F3D2E] shadow-[0_12px_28px_-10px_rgb(197_160_89/0.75)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B8924A] hover:shadow-[0_16px_34px_-10px_rgb(197_160_89/0.95)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
                >
                  Book Room
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-0.5" />
                </button>

                <Link
                  href="/games/"
                  className="group/link inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-5 py-3 text-[13.5px] font-semibold text-white/90 backdrop-blur-md transition-all duration-300 hover:border-white/45 hover:bg-white/[0.15] hover:text-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#C5A059]"
                >
                  Compare all rooms
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/link:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>
          </div>

          {/* right column: unobstructed simulator view + discreet frosted room badge */}
          <div className="flex justify-start lg:col-span-6 lg:justify-end xl:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={room.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease }}
                className="inline-flex flex-wrap items-center gap-3 rounded-2xl border border-white/20 bg-[#0A2A1F]/65 px-4 py-3 text-white shadow-[0_16px_40px_-16px_rgb(0_0_0/0.65)] backdrop-blur-xl sm:rounded-full sm:px-5"
              >
                <span className="text-[11px] font-bold tracking-[0.2em] text-[#C5A059] uppercase">
                  Room 0{activeIndex + 1}
                </span>
                <span aria-hidden className="h-3.5 w-px bg-white/20" />
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  <Users className="h-3.5 w-3.5 text-[#C5A059]" />
                  {room.capacity}
                </span>
                {highlights
                  .filter((h) => h !== room.capacity)
                  .map((h) => (
                    <span key={h} className="inline-flex items-center gap-1.5 text-[12.5px] text-white/85">
                      <span aria-hidden className="h-3.5 w-px bg-white/20" />
                      <Check className="h-3.5 w-3.5 text-[#C5A059]" />
                      {h}
                    </span>
                  ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* quiet frosted terms strip */}
      <div className="relative z-[2] border-t border-white/15 bg-[#0A2A1F]/65 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-5 py-3.5 sm:px-8">
          <ul className="flex flex-col gap-1.5 text-[12px] leading-snug text-white/75 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            {TERMS.map((t) => (
              <li key={t} className="flex items-start gap-2 lg:max-w-[32%]">
                <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C5A059]" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
