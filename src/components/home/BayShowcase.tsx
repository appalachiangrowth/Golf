"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Calendar, ChevronRight, Scale, Users } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { PHOTOS, type PhotoDef } from "@/data/media";
import { cn, currency } from "@/lib/format";
import type { BayId } from "@/types/lounge";

const ease = [0.22, 1, 0.36, 1] as const;

/** Indoor simulator shots used when a room has no photo of its own (free under the Unsplash License). */
const SHOWCASE_PHOTOS: PhotoDef[] = [
  // unsplash.com/photos/d9GBX1a9dQ4: indoor golf room with a course on the big screen
  { ...PHOTOS.homeHero, position: "60% center" },
  // unsplash.com/photos/ALIMs7YpmkI: golfer practising a swing indoors on a mat
  { id: "photo-1762951359246-04032fbbbf55", alt: "Golfer practising indoors on a hitting mat", position: "60% center" },
  // unsplash.com/photos/V04Gm2rxfEw: indoor chipping setup with a launch monitor beside the mat
  { id: "photo-1763114696334-6efac2769d6b", alt: "Indoor practice mat with a launch monitor beside the ball", position: "60% center" },
];

/** "4-6 Players" → "4 – 6 Players" */
const prettyCapacity = (s: string) => s.replace(/(\d)\s*[-–]\s*(\d)/g, "$1 – $2");

/**
 * Home: compact split card — room picker on a clean white panel (left) and a
 * photo of the selected simulator bay behind a curved green edge (right).
 * Hover / tap a room to preview it; the chevron or "Book Room" opens booking with that room selected.
 */
export default function BayShowcase({ onBook }: { onBook: (room: BayId) => void }) {
  const reduce = useReducedMotion();
  const { bays: BAYS } = useSite();
  const [activeId, setActiveId] = useState<BayId>(BAYS[0]?.id ?? "");
  const activeIndex = Math.max(0, BAYS.findIndex((b) => b.id === activeId));
  const room = BAYS[activeIndex];
  if (!room) return null;
  const many = BAYS.length > 4;

  return (
    <section aria-labelledby="simulator-rooms-heading" className="relative z-[3] bg-ivory py-12 lg:py-14">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <Reveal>
          <div className="relative grid overflow-hidden rounded-[32px] bg-white shadow-[0_1px_2px_rgb(17_24_39/0.04),0_24px_60px_-28px_rgb(17_24_39/0.25)] ring-1 ring-line lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
            {/* ---------------- photo (right on desktop, top on mobile) ---------------- */}
            <div className="relative order-first h-60 overflow-hidden bg-[#111827] sm:h-72 lg:order-last lg:h-auto lg:min-h-[500px]">
              {/* every room's photo is loaded up front and crossfaded, so switching rooms is instant */}
              {BAYS.map((b, i) => {
                const shown = b.id === room.id;
                return (
                  <div
                    key={b.id}
                    aria-hidden={!shown}
                    className={cn(
                      "absolute inset-0 transition-[opacity,transform] duration-700 ease-out",
                      shown ? "z-[1] scale-100 opacity-100" : cn("z-0 opacity-0", !reduce && "scale-[1.04]"),
                    )}
                  >
                    <Photo
                      photo={{ ...SHOWCASE_PHOTOS[i % SHOWCASE_PHOTOS.length], src: b.imageUrl }}
                      className="h-full w-full"
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      width={1600}
                    />
                  </div>
                );
              })}
              {/* crisp, slightly darkened bottom for the caption */}
              <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/45 via-transparent to-transparent" />

              {/* curved white + green edge blending into the white panel (desktop) */}
              <svg aria-hidden viewBox="0 0 160 600" preserveAspectRatio="none" className="pointer-events-none absolute inset-y-0 -left-px z-[3] hidden h-full w-[150px] lg:block">
                <defs>
                  <linearGradient id="sgz-edge" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#13961B" />
                    <stop offset="55%" stopColor="#0E7C14" />
                    <stop offset="100%" stopColor="#13961B" />
                  </linearGradient>
                </defs>
                <path d="M0 0 H104 C34 170 30 420 118 600 H0 Z" fill="#ffffff" />
                <path d="M104 0 C34 170 30 420 118 600" fill="none" stroke="url(#sgz-edge)" strokeWidth="9" />
                <path d="M122 0 C56 170 52 420 138 600" fill="none" stroke="#13961B" strokeOpacity="0.35" strokeWidth="3" />
              </svg>
              {/* mobile: soft green rule under the photo */}
              <span aria-hidden className="absolute inset-x-0 bottom-0 z-[3] h-1.5 bg-gradient-to-r from-forest via-emerald to-forest lg:hidden" />

              {/* caption */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.35, ease }}
                  className="absolute right-5 bottom-5 left-5 z-[4] flex flex-wrap items-center justify-between gap-3 lg:left-[150px]"
                >
                  <span className="rounded-full bg-white/95 px-4 py-2 text-[13px] font-semibold text-ink shadow-lg">
                    {room.shortName} <span className="text-mute">·</span> {prettyCapacity(room.capacity)}
                  </span>
                  {room.peakRate && room.peakRate !== room.hourlyRate && (
                    <span className="rounded-full bg-black/45 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-md">
                      Peak {currency(room.peakRate)}/hr
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* ---------------- room picker ---------------- */}
            <div className="relative px-5 py-8 sm:px-10 lg:py-11 lg:pr-4 lg:pl-12">
              <h2 id="simulator-rooms-heading" className="display relative text-[2.1rem] leading-[1.05] text-ink sm:text-[2.6rem]">
                Choose Your
                <span className="block text-forest">Simulator Room</span>
              </h2>
              <span aria-hidden className="mt-4 block h-1.5 w-20 rounded-full bg-gradient-to-r from-forest to-emerald" />

              <ul
                role="listbox"
                aria-label="Simulator rooms"
                aria-activedescendant={`room-opt-${room.id}`}
                className={cn("relative mt-7 space-y-3", many && "max-h-[332px] overflow-y-auto py-1 pr-2")}
              >
                {BAYS.map((b, i) => {
                  const active = b.id === room.id;
                  return (
                    <motion.li
                      initial={reduce ? false : { opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      whileHover={reduce ? undefined : { y: -2 }}
                      viewport={{ once: true, margin: "-40px" }}
                      transition={{ duration: 0.5, delay: 0.15 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                      key={b.id}
                      id={`room-opt-${b.id}`}
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveId(b.id)}
                      className={cn(
                        "group flex items-center gap-3 rounded-full border bg-white py-2.5 pr-2.5 pl-2.5 transition-all duration-300 ease-out sm:gap-4",
                        active
                          ? "border-forest/50 shadow-[0_12px_28px_-14px_rgb(14_124_20/0.55)] ring-4 ring-forest/[0.08]"
                          : "border-line shadow-[0_2px_6px_-2px_rgb(17_24_39/0.06)] hover:border-forest/45 hover:shadow-[0_12px_26px_-16px_rgb(14_124_20/0.45)]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(b.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-full text-left outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:gap-4"
                      >
                        <span
                          className={cn(
                            "grid h-11 w-11 shrink-0 place-items-center rounded-full text-[15px] font-extrabold text-white tabular-nums transition-all duration-300 group-hover:scale-105 sm:h-12 sm:w-12",
                            active ? "bg-gradient-to-br from-emerald to-forest-soft shadow-[0_6px_14px_-4px_rgb(14_124_20/0.6)]" : "bg-forest",
                          )}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span aria-hidden className="hidden h-9 w-px shrink-0 bg-line sm:block" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16px] font-bold text-ink sm:text-[17px]">{b.shortName}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] whitespace-nowrap text-mute">
                            <Users className="h-3.5 w-3.5 shrink-0" />
                            {prettyCapacity(b.capacity)}
                          </span>
                        </span>
                        <span aria-hidden className="hidden h-9 w-px shrink-0 bg-line sm:block" />
                        <span className="shrink-0 text-right">
                          <span className="text-[20px] font-extrabold tracking-[-0.02em] text-ink tabular-nums sm:text-[22px]">{currency(b.hourlyRate)}</span>
                          <span className="text-[13px] font-semibold text-mute">/hr</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onBook(b.id)}
                        aria-label={`Book ${b.name}`}
                        title={`Book ${b.shortName}`}
                        className={cn(
                          "grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-forest/40",
                          active ? "bg-forest text-white hover:bg-forest-soft" : "bg-mist text-forest group-hover:bg-tint",
                        )}
                      >
                        <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onBook(room.id)}
                  className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-emerald to-forest px-7 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(14_124_20/0.65)] transition-all duration-300 active:scale-[0.98] outline-none hover:-translate-y-0.5 hover:from-forest hover:to-forest-soft focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2"
                >
                  <Calendar className="h-[18px] w-[18px]" />
                  Book {room.shortName}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </button>
                <Link
                  href="/games/"
                  className="inline-flex h-13 items-center justify-center gap-2.5 rounded-full border-2 border-forest/80 bg-white group px-7 text-[15px] font-bold text-forest transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] outline-none hover:bg-tint focus-visible:ring-2 focus-visible:ring-forest/40"
                >
                  <Scale className="h-[18px] w-[18px]" />
                  Compare Rooms
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
