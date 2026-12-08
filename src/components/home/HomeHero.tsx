"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { useSite } from "@/context/SiteContext";
import { mediaUrl } from "@/services/content";
import { ArrowRight, Chart, Flag, Play, Users } from "@/components/ui/Icons";

const ease = [0.22, 1, 0.36, 1] as const;

/** how many upcoming frames to preload (keeps first load light) */
const PRELOAD_AHEAD = 2;

const PILL_ICONS = [Flag, Users, Chart, Flag];

/** Crossfading, slowly zooming photo slideshow (photos are managed in Admin → Home Hero). */
function Slideshow({ slides, slideMs }: { slides: string[]; slideMs: number }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  // photos that fail to load are skipped instead of leaving a blank frame
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const frames = slides.map((src) => mediaUrl(src) ?? src).filter((src) => src && !failed[src]);
  const count = frames.length;

  useEffect(() => {
    if (reduce || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), slideMs);
    return () => window.clearInterval(id);
  }, [reduce, count, slideMs]);

  const current = count ? frames[index % count] : null;

  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_20%,#13961B_0%,#0A5E0F_45%,#06470A_100%)]">
      <AnimatePresence initial={false}>
        {current && (
          <motion.div
            key={`${index}-${current}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: reduce ? 1.04 : 1.12 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.6, ease: "easeInOut" },
              scale: { duration: (slideMs + 600) / 1000, ease: "linear" },
            }}
          >
            <Image
              src={current}
              alt=""
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover"
              onError={() => setFailed((f) => ({ ...f, [current]: true }))}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* preload the next frames so crossfades never flash */}
      <div className="sr-only" aria-hidden>
        {count > 1 &&
          Array.from({ length: Math.min(PRELOAD_AHEAD, count - 1) }, (_, k) => frames[(index + k + 1) % count]).map((src) => (
            <Image key={src} src={src} alt="" width={16} height={9} sizes="100vw" loading="eager" onError={() => setFailed((f) => ({ ...f, [src]: true }))} />
          ))}
      </div>
    </div>
  );
}

export default function HomeHero({ onBook }: { onBook: () => void }) {
  const { content, fill } = useSite();
  const reduce = useReducedMotion();
  const hero = content.hero;
  const pills = hero.pills.map((label, i) => ({ Icon: PILL_ICONS[i % PILL_ICONS.length], label: fill(label) }));

  // z-[3] keeps the hero above the page sections that follow
  return (
    <section className="relative z-[3] flex min-h-[64svh] flex-col overflow-hidden sm:min-h-[90vh] bg-[#111827]">
      {/* background: photo slideshow */}
      <div className="absolute inset-0 z-0">
        <Slideshow slides={hero.slides} slideMs={hero.slideMs} />
      </div>

      {/* legibility overlays */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black/55 via-black/15 to-black/65" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(70%_60%_at_50%_50%,transparent_0%,rgb(0_0_0/0.35)_100%)]" />

      {/* frosted-glass card */}
      <div className="relative z-[2] flex flex-1 items-center justify-center px-5 pt-20 pb-5 sm:px-8 sm:pt-28 sm:pb-8">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease }}
          className="w-full max-w-xl rounded-[28px] border border-white/25 bg-white/[0.12] px-5 py-6 text-center shadow-[0_20px_60px_-25px_rgb(0_0_0/0.6)] backdrop-blur-[6px] sm:px-6 sm:py-8 md:px-10 md:py-10"
        >
          {hero.eyebrow && <p className="flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-white/85 uppercase sm:gap-3 sm:text-xs sm:tracking-[0.22em]">
            <span className="h-px w-4 bg-white/50 sm:w-6" />
            {hero.eyebrow}
            <span className="h-px w-4 bg-white/50 sm:w-6" />
          </p>}

          <h1 className="mt-3 text-[30px] leading-[1.05] sm:mt-4 font-extrabold tracking-[-0.035em] [text-shadow:0_2px_18px_rgb(0_0_0/0.35)] sm:text-[44px] md:text-[50px]">
            <span className="block text-white">{hero.title}</span>
            {hero.accent && <span className="block text-white">{hero.accent}</span>}
          </h1>

          <p className="mx-auto mt-3 max-w-md text-[14px] sm:mt-4 sm:text-[15px] leading-relaxed text-white/85 [text-shadow:0_1px_10px_rgb(0_0_0/0.4)]">{hero.subtext}</p>

          <div className="mt-5 flex flex-col items-stretch justify-center gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:gap-3">
            <button
              onClick={onBook}
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(14_124_20/0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0A5E0F] focus-visible:ring-2 focus-visible:ring-[#0E7C14]/40 focus-visible:outline-none"
            >
              {hero.primaryCta}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
            {hero.secondaryCta && (
            <Link
              href={hero.secondaryHref || "/games/"}
              className="group inline-flex items-center justify-center gap-2.5 rounded-full border border-white/35 bg-white/10 px-6 py-3 text-[14.5px] font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#0E7C14]/40 focus-visible:outline-none"
            >
              <Play className="h-5 w-5 text-white" />
              {hero.secondaryCta}
            </Link>
            )}
          </div>
        </motion.div>
      </div>

      {/* bottom dark-glass pill bar */}
      {pills.length > 0 && (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.8, ease }}
        className="relative z-[2] flex justify-center px-4 pb-5 sm:pb-10"
      >
        <ul className="flex items-stretch justify-center divide-x divide-white/20 rounded-2xl border border-white/25 bg-[linear-gradient(135deg,rgb(19_150_27/0.92),rgb(10_94_15/0.92))] px-2 py-2 text-[13px] font-semibold text-white shadow-[0_18px_40px_-16px_rgb(10_94_15/0.8)] backdrop-blur-md sm:rounded-full sm:px-3 sm:py-2 sm:text-sm">
          {pills.map(({ Icon, label }, i) => (
            <motion.li
              key={label}
              initial={reduce ? false : { opacity: 0, y: 14, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.65 + i * 0.12, duration: 0.55, ease }}
              className="group flex cursor-default flex-col items-center justify-center gap-1.5 px-3 py-1.5 text-center sm:flex-row sm:gap-2 sm:px-5 sm:text-left"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 transition-all duration-300 group-hover:scale-110 group-hover:rotate-[-8deg] group-hover:bg-white group-hover:text-forest group-active:scale-95">
                <Icon className="h-4 w-4" />
              </span>
              <span className="leading-tight transition-transform duration-300 group-hover:translate-x-0.5 sm:whitespace-nowrap">{label}</span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
      )}
    </section>
  );
}
