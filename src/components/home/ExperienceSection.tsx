"use client";

import { motion, useReducedMotion } from "framer-motion";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { FairwayWaves, FeatureTrio, Swoosh } from "@/components/ui/Decor";
import { Flag } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { PHOTOS } from "@/data/media";

/* Three slanted capsules that together show one continuous landscape photo. */
const PANEL_W = 27; // % of the frame width
const PANELS = [6, 36.5, 67]; // left edge of each capsule, % of the frame width
const SKEW = 16; // degrees
const OVERSCAN = 30; // extra photo width either side (% of frame) so skewed corners stay covered

/** "Swing into Precision, Play with Passion" — copy + feature badges on the left, slanted photo panels on the right. */
export default function ExperienceSection() {
  const { content } = useSite();
  const { about, brand } = content;
  const reduce = useReducedMotion();
  const photo = { ...PHOTOS.course, src: about.imageUrl || null };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-paper via-paper to-mist/60 pt-20 pb-36 lg:pt-28 lg:pb-44">
      {/* soft light behind the copy */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgb(19_150_27/0.08),transparent_65%)]" />
      <FairwayWaves strong className="h-32 lg:h-40" />

      <div className="relative z-[2] mx-auto grid max-w-7xl items-center gap-14 px-6 sm:px-8 lg:grid-cols-12 lg:gap-10">
        {/* copy */}
        <div className="lg:col-span-6">
          <Reveal>
            <p className="flex items-center gap-3 text-[13px] font-bold tracking-[0.26em] text-forest uppercase sm:text-[14px]">
              <span aria-hidden className="h-[2px] w-7 rounded-full bg-forest/70" />
              <Flag className="h-7 w-7 text-forest" strokeWidth={2.2} />
              <span>{brand.name}</span>
              <span aria-hidden className="h-[2px] w-16 rounded-full bg-forest/70" />
            </p>
          </Reveal>

          <Reveal delay={0.06}>
            <h2 className="mt-6 text-[40px] leading-[1.04] font-extrabold tracking-[-0.035em] text-[#0B3B10] sm:text-[52px] lg:text-[58px]">
              {about.title}
              {about.accent && (
                <span className="relative block pr-2 pb-3 text-emerald italic">
                  {about.accent}
                  <Swoosh className="absolute right-0 -bottom-1 h-3.5 w-[64%] sm:h-4" color="#13961B" />
                </span>
              )}
            </h2>
          </Reveal>

          {about.paragraphs.map((p, i) => (
            <Reveal key={i} delay={0.12 + i * 0.04}>
              <p className={`${i === 0 ? "mt-7" : "mt-3"} max-w-xl text-[17px] leading-relaxed text-body`}>{p}</p>
            </Reveal>
          ))}

          <FeatureTrio className="mt-10 max-w-lg" />
        </div>

        {/* slanted photo panels */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-[10/9] w-full max-w-[600px]">
            {/* green sweep behind the panels */}
            <svg aria-hidden viewBox="0 0 600 540" className="absolute inset-0 h-full w-full overflow-visible">
              <path d="M40 520C210 560 470 520 590 330" fill="none" stroke="#13961B" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
              <path d="M560 30C610 120 600 230 560 300" fill="none" stroke="#13961B" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
            </svg>

            {PANELS.map((left, i) => (
              <motion.div
                key={left}
                initial={reduce ? false : { opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.8, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-[3%]"
                style={{ left: `${left}%`, width: `${PANEL_W}%` }}
              >
                <div
                  className="group/panel relative h-full overflow-hidden rounded-full bg-tint shadow-[0_0_0_4px_#fff,0_0_0_6.5px_rgb(19_150_27/0.85),0_28px_50px_-24px_rgb(10_94_15/0.6)] transition-transform duration-500 hover:-translate-y-1.5"
                  style={{ transform: `skewX(-${SKEW}deg)` }}
                >
                  {/* un-skewed, full-frame photo, offset so the three capsules line up as one picture */}
                  <div
                    className="absolute inset-y-0"
                    style={{ left: `${(-(left + OVERSCAN) / PANEL_W) * 100}%`, width: `${((100 + 2 * OVERSCAN) / PANEL_W) * 100}%`, transform: `skewX(${SKEW}deg)` }}
                  >
                    <Photo
                      photo={photo}
                      className="h-full w-full transition-transform duration-700 group-hover/panel:scale-[1.04]"
                      sizes="(min-width: 1024px) 600px, 100vw"
                      width={1400}
                    />
                  </div>
                  {/* glass highlight */}
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/20 via-transparent to-transparent" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
