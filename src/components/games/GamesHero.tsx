"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { FairwayWaves, FeatureTrio, Swoosh } from "@/components/ui/Decor";
import { ArrowRight, Trophy } from "@/components/ui/Icons";
import { GOLFER_PATH, GOLFER_VIEWBOX } from "@/components/ui/golferPath";
import { PHOTOS, unsplashUrl, type PhotoDef } from "@/data/media";

/** Organic frame for the hero photo (objectBoundingBox units, 0–1). */
const BLOB =
  "M0.2,0.04 C0.36,-0.01 0.78,-0.005 0.9,0.03 C0.985,0.06 1,0.15 1,0.3 L1,0.78 C1,0.93 0.93,0.995 0.78,0.995 L0.36,0.995 C0.16,0.995 0.03,0.9 0.03,0.7 C0.03,0.55 0.1,0.47 0.07,0.33 C0.04,0.18 0.07,0.08 0.2,0.04 Z";

interface GamesHeroProps {
  title: string;
  accent?: string;
  intro?: string;
  ctaLabel: string;
  onBook: () => void;
  onCompare: () => void;
  photo?: PhotoDef;
}

/** Games page hero — copy and buttons on the left, golfer silhouette in front of a framed room photo on the right. */
export default function GamesHero({ title, accent, intro, ctaLabel, onBook, onCompare, photo = PHOTOS.games }: GamesHeroProps) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const fairway = unsplashUrl(PHOTOS.fairway.id, 900);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-paper via-paper to-mist/50 pt-28 pb-40 lg:pt-32 lg:pb-44">
      <div aria-hidden className="pointer-events-none absolute -top-48 right-[-10%] h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgb(19_150_27/0.10),transparent_65%)]" />
      <FairwayWaves strong className="h-36 lg:h-44" />

      <div className="relative z-[2] mx-auto grid max-w-7xl items-center gap-12 px-6 sm:px-8 lg:grid-cols-12 lg:gap-6">
        {/* copy */}
        <div className="lg:col-span-6">
          <Reveal>
            <p className="flex items-center gap-3 text-[13px] font-bold tracking-[0.22em] text-ink uppercase sm:text-[14px]">
              <Trophy className="h-8 w-8 text-forest" strokeWidth={2.1} />
              Games <span className="text-forest">•</span> Practice <span className="text-forest">•</span> Compete
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-6 text-[44px] leading-[1.02] font-extrabold tracking-[-0.04em] text-ink sm:text-[56px] lg:text-[60px] xl:text-[64px]">
              {title}
              {accent && (
                <span className="relative block pb-4 text-forest italic">
                  {accent}
                  <Swoosh className="absolute -bottom-0.5 left-[28%] h-4 w-[58%]" color="#0E7C14" />
                </span>
              )}
            </h1>
          </Reveal>
          {intro && (
            <Reveal delay={0.12}>
              <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-body sm:text-[18px]">{intro}</p>
            </Reveal>
          )}
          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={onBook}
                className="press group inline-flex h-14 items-center gap-3 rounded-full bg-forest px-8 text-[16px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(14_124_20/0.65)] outline-none hover:-translate-y-0.5 hover:bg-forest-soft focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2"
              >
                {ctaLabel}
                <ArrowRight className="h-5 w-5" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={onCompare}
                className="press group inline-flex h-14 items-center gap-3 rounded-full border-2 border-forest/80 bg-white px-8 text-[16px] font-bold text-ink outline-none hover:-translate-y-0.5 hover:bg-tint focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2"
              >
                Compare Rooms
                <ArrowRight className="h-5 w-5 text-forest" strokeWidth={2.2} />
              </button>
            </div>
          </Reveal>
        </div>

        {/* visual */}
        <div className="relative h-[340px] sm:h-[460px] lg:col-span-6 lg:h-[540px]">
          {/* framed photo */}
          <motion.div
            initial={reduce ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-0 right-0 bottom-2 w-[74%]"
          >
            <svg aria-hidden className="absolute h-0 w-0">
              <clipPath id={`blob-${uid}`} clipPathUnits="objectBoundingBox">
                <path d={BLOB} />
              </clipPath>
            </svg>
            {/* green sweeps behind the frame */}
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute -inset-[4%] h-[108%] w-[108%] overflow-visible">
              <path d="M18 3C40 -4 82 -3 95 2C104 6 104 18 103 34" fill="none" stroke="#13961B" strokeOpacity="0.35" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
              <path d="M104 22C108 50 106 82 96 98" fill="none" stroke="#0E7C14" strokeWidth="14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d="M101 10C106 40 106 75 99 96" fill="none" stroke="#13961B" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="absolute inset-0" style={{ clipPath: `url(#blob-${uid})` }}>
              <div className="absolute inset-0 bg-white" />
              <div className="absolute inset-[5px]" style={{ clipPath: `url(#blob-${uid})` }}>
                <Photo photo={photo} className="h-full w-full" sizes="(min-width: 1024px) 520px, 80vw" width={1200} priority />
              </div>
            </div>
          </motion.div>

          {/* golfer silhouette: green gradient body with the fairway showing through the legs */}
          <motion.svg
            aria-hidden
            viewBox={GOLFER_VIEWBOX}
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-0 left-[-4%] h-[104%] w-auto drop-shadow-[0_18px_30px_rgb(10_94_15/0.35)] sm:left-[2%] lg:left-[2%]"
          >
            <defs>
              <clipPath id={`golfer-${uid}`}>
                <path d={GOLFER_PATH} fillRule="evenodd" />
              </clipPath>
              <linearGradient id={`golfer-fill-${uid}`} x1="0" x2="0.3" y1="0" y2="1">
                <stop offset="0" stopColor="#2FB534" />
                <stop offset="0.55" stopColor="#13961B" />
                <stop offset="1" stopColor="#0E7C14" />
              </linearGradient>
              <linearGradient id={`golfer-fade-${uid}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.62" stopColor="#fff" stopOpacity="1" />
              </linearGradient>
              <mask id={`golfer-mask-${uid}`}>
                <rect x="0" y="0" width="2000" height="2000" fill={`url(#golfer-fade-${uid})`} />
              </mask>
            </defs>
            <path d={GOLFER_PATH} fillRule="evenodd" fill="none" stroke="#ffffff" strokeWidth="18" strokeLinejoin="round" />
            <g clipPath={`url(#golfer-${uid})`}>
              <rect x="0" y="0" width="2000" height="2000" fill={`url(#golfer-fill-${uid})`} />
              <image
                href={fairway}
                x="560"
                y="820"
                width="400"
                height="960"
                preserveAspectRatio="xMidYMid slice"
                mask={`url(#golfer-mask-${uid})`}
                opacity="0.9"
              />
            </g>
          </motion.svg>
        </div>
      </div>

      {/* feature row */}
      <div className="relative z-[2] mx-auto mt-14 max-w-7xl px-6 sm:px-8 lg:mt-10">
        <FeatureTrio variant="inline" />
      </div>
    </section>
  );
}
