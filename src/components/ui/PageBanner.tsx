"use client";

import { motion, useReducedMotion } from "framer-motion";
import Photo from "./Photo";
import { ArrowRight, Calendar } from "./Icons";
import type { PhotoDef } from "@/data/media";

const ease = [0.22, 1, 0.36, 1] as const;

interface PageBannerProps {
  title: string;
  photo: PhotoDef;
  /** green "Book Activity" button */
  cta: { label: string; onClick: () => void };
  /** transparent (glass) button */
  secondary?: { label: string; onClick: () => void };
}

/**
 * Inner-page hero: a photo filling about half the screen, with a frosted glass panel
 * holding a bold black headline, a transparent button and a "Book Activity" button.
 */
export default function PageBanner({ title, photo, cta, secondary }: PageBannerProps) {
  const reduce = useReducedMotion();
  return (
    <section className="relative isolate flex h-[50vh] min-h-[360px] max-h-[560px] items-center overflow-hidden px-4 py-6 sm:px-6 lg:py-8">
      {/* softly blurred photo */}
      <motion.div
        aria-hidden
        initial={reduce ? false : { scale: 1.12 }}
        animate={{ scale: 1.05 }}
        transition={{ duration: 1.6, ease }}
        className="absolute inset-0 -z-10"
      >
        <Photo photo={photo} priority className="h-full w-full blur-[3px]" sizes="100vw" width={2000} />
      </motion.div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-white/10 via-transparent to-black/10" />

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease, delay: 0.1 }}
        className="mx-auto flex w-full max-w-7xl flex-col items-center rounded-[28px] border border-white/60 bg-white/55 px-6 py-8 text-center shadow-[0_30px_60px_-30px_rgb(17_24_39/0.35)] backdrop-blur-md sm:py-10 lg:py-11"
      >
        <h1 className="max-w-3xl text-[32px] leading-[1.06] font-extrabold tracking-[-0.035em] text-balance text-black sm:text-[46px] lg:text-[58px]">
          {title}
        </h1>
        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
          {secondary && (
            <button
              type="button"
              onClick={secondary.onClick}
              className="press group inline-flex h-12 items-center gap-2.5 rounded-full border-2 border-black/70 bg-white/20 px-7 text-[15px] font-bold text-black backdrop-blur-sm outline-none hover:-translate-y-0.5 hover:bg-white/50 focus-visible:ring-2 focus-visible:ring-black/40 sm:h-[52px]"
            >
              {secondary.label}
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </button>
          )}
          <button
            type="button"
            onClick={cta.onClick}
            className="press group inline-flex h-12 items-center gap-2.5 rounded-full bg-forest px-7 text-[15px] font-bold text-white shadow-[0_14px_30px_-12px_rgb(14_124_20/0.7)] outline-none hover:-translate-y-0.5 hover:bg-forest-soft focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:ring-offset-2 sm:h-[52px]"
          >
            <Calendar className="h-[18px] w-[18px]" strokeWidth={2} />
            {cta.label}
          </button>
        </div>
      </motion.div>
    </section>
  );
}
