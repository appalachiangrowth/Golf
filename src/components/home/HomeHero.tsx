"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { useSite } from "@/context/SiteContext";
import { isVideo, mediaUrl } from "@/services/content";
import { PHOTOS, unsplashUrl, type PhotoDef } from "@/data/media";
import { ArrowRight, Chart, Flag, Play, Users } from "@/components/ui/Icons";

const ease = [0.22, 1, 0.36, 1] as const;

/** Used when no hero media is set in the Admin Panel: drop an MP4 here and it takes over. */
const DEFAULT_HERO_VIDEO = "/videos/hero-lounge.mp4";

/** Extra hero-only frames (free under the Unsplash License). */
const EXTRA: Record<string, PhotoDef> = {
  // unsplash.com/photos/ne9A1Iezshs: putting green set up in a living room
  livingGreen: { id: "photo-1762955178856-dfd83bdbed45", alt: "" },
  // unsplash.com/photos/h58RSCTn2vI: indoor putting green with balls and club
  indoorGreen: { id: "photo-1762951498879-8cadfba269ab", alt: "" },
  // unsplash.com/photos/3TYtq5hmQqM: ball dispenser on green turf
  dispenser: { id: "photo-1763002487829-a177254d758e", alt: "" },
  // unsplash.com/photos/uy5ZEqUOscs: close-up of a golf ball
  ballClose: { id: "photo-1562204320-31975a5e09ce", alt: "" },
};

/** Fallback slideshow: 13 frames × 1.5s ≈ a 20-second loop. */
const SLIDES: PhotoDef[] = [
  PHOTOS.homeHero,
  PHOTOS.room1,
  EXTRA.livingGreen,
  PHOTOS.games,
  PHOTOS.lessonsHero,
  EXTRA.indoorGreen,
  PHOTOS.room2,
  PHOTOS.craft,
  PHOTOS.analysis,
  EXTRA.dispenser,
  PHOTOS.room3,
  EXTRA.ballClose,
  PHOTOS.membership,
];
const SLIDE_MS = 1500;
/** how many upcoming frames to preload (keeps first load light) */
const PRELOAD_AHEAD = 2;

const PILL_ICONS = [Flag, Users, Chart, Flag];

/** Crossfading, slowly zooming photo slideshow shown until (or unless) the video plays. */
function Slideshow({ paused }: { paused: boolean }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (paused || reduce) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [paused, reduce]);

  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_20%,#1E5C45_0%,#14532D_45%,#0A2A1F_100%)]">
      <AnimatePresence initial={false}>
        {!failed[index] && (
          <motion.div
            key={index}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: reduce ? 1.04 : 1.12 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.6, ease: "easeInOut" },
              scale: { duration: (SLIDE_MS + 600) / 1000, ease: "linear" },
            }}
          >
            <Image
              src={unsplashUrl(SLIDES[index].id, 2400)}
              alt=""
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover"
              onError={() => setFailed((f) => ({ ...f, [index]: true }))}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* preload the next frames so crossfades never flash */}
      <div className="sr-only" aria-hidden>
        {Array.from({ length: PRELOAD_AHEAD }, (_, k) => SLIDES[(index + k + 1) % SLIDES.length]).map((s) => (
          <Image key={s.id} src={unsplashUrl(s.id, 2400)} alt="" width={16} height={9} sizes="100vw" loading="eager" />
        ))}
      </div>
    </div>
  );
}

export default function HomeHero({ onBook }: { onBook: () => void }) {
  const { content, fill } = useSite();
  const hero = content.hero;
  const media = mediaUrl(hero.mediaUrl);
  const heroImage = media && !isVideo(media) ? media : null;
  const heroVideo = media ? (isVideo(media) ? media : null) : DEFAULT_HERO_VIDEO;
  const pills = hero.pills.map((label, i) => ({ Icon: PILL_ICONS[i % PILL_ICONS.length], label: fill(label) }));
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  // z-[3] keeps the ambient golf-ball layer (z-[1]) out of the hero
  return (
    <section className="relative z-[3] flex min-h-[90vh] flex-col overflow-hidden bg-[#0A2A1F]">
      {/* background: slideshow fallback → video */}
      <div className="absolute inset-0 z-0">
        {heroImage ? (
          <Image src={heroImage} alt="" fill priority sizes="100vw" className="object-cover" />
        ) : (
          <Slideshow paused={videoReady} />
        )}
        {heroVideo && !videoFailed && (
          <video
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
            style={{ opacity: videoReady ? 1 : 0 }}
            src={heroVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
          />
        )}
      </div>

      {/* legibility overlays */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#0A2A1F]/75 via-[#0A2A1F]/30 to-[#0A2A1F]/85" />
      <div className="absolute inset-0 z-0 bg-[radial-gradient(70%_60%_at_50%_50%,transparent_0%,rgb(10_42_31/0.35)_100%)]" />

      {/* frosted-glass card */}
      <div className="relative z-[2] flex flex-1 items-center justify-center px-5 pt-24 pb-8 sm:px-8 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease }}
          className="w-full max-w-xl rounded-[28px] border border-white/25 bg-white/[0.12] px-6 py-8 text-center shadow-[0_20px_60px_-25px_rgb(0_0_0/0.6)] backdrop-blur-[6px] md:px-10 md:py-10"
        >
          {hero.eyebrow && <p className="flex items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-white/85 uppercase sm:gap-3 sm:text-xs sm:tracking-[0.22em]">
            <span className="h-px w-4 bg-white/50 sm:w-6" />
            {hero.eyebrow}
            <span className="h-px w-4 bg-white/50 sm:w-6" />
          </p>}

          <h1 className="mt-4 text-[34px] leading-[1.05] font-extrabold tracking-[-0.035em] [text-shadow:0_2px_18px_rgb(0_0_0/0.35)] sm:text-[44px] md:text-[50px]">
            <span className="block text-white">{hero.title}</span>
            {hero.accent && <span className="block text-[#C5A059]">{hero.accent}</span>}
          </h1>

          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-white/85 [text-shadow:0_1px_10px_rgb(0_0_0/0.4)]">{hero.subtext}</p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <button
              onClick={onBook}
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#C5A059] px-6 py-3 text-[14.5px] font-semibold text-[#0F3D2E] shadow-[0_10px_24px_-10px_rgb(197_160_89/0.8)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#B8924A] focus-visible:ring-2 focus-visible:ring-[#0F3D2E]/40 focus-visible:outline-none"
            >
              {hero.primaryCta}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </button>
            {hero.secondaryCta && (
            <Link
              href={hero.secondaryHref || "/games/"}
              className="group inline-flex items-center justify-center gap-2.5 rounded-full border border-white/35 bg-white/10 px-6 py-3 text-[14.5px] font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#0F3D2E]/40 focus-visible:outline-none"
            >
              <Play className="h-5 w-5 text-[#C5A059]" />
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
        className="relative z-[2] flex justify-center px-4 pb-8 sm:pb-10"
      >
        <ul className="flex items-stretch justify-center divide-x divide-white/15 rounded-2xl border border-white/15 bg-[#0A2A1F]/75 px-4 py-3 text-[13px] font-medium text-white/90 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.7)] backdrop-blur-md sm:rounded-full sm:px-8 sm:py-3.5 sm:text-sm">
          {pills.map(({ Icon, label }) => (
            <li key={label} className="flex flex-col items-center justify-center gap-1.5 px-3 text-center sm:flex-row sm:gap-2 sm:px-6 sm:text-left">
              <Icon className="h-4 w-4 shrink-0 text-[#C5A059]" />
              <span className="leading-tight sm:whitespace-nowrap">{label}</span>
            </li>
          ))}
        </ul>
      </motion.div>
      )}
    </section>
  );
}
