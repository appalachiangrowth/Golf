"use client";

import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { useSite } from "@/context/SiteContext";
import { PHOTOS } from "@/data/media";

/** About / experience section (Admin → About & Highlights): copy on the left, photo on the right. */
export default function ExperienceSection() {
  const { about } = useSite().content;
  return (
    <section className="py-24 lg:py-32">
      <div className="relative z-[2] mx-auto grid max-w-7xl gap-14 px-6 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-16">
        {/* copy (left) */}
        <Reveal className="order-2 lg:order-1 lg:col-span-6">
          <p className="flex items-center gap-4 text-xs font-semibold tracking-[0.24em] text-[#14532D] uppercase">
            <span className="h-[2px] w-10 rounded-full bg-[#C5A059]" />
            {about.eyebrow}
          </p>
          <h2 className="mt-6 text-[38px] leading-[1.06] font-extrabold tracking-[-0.035em] text-[#0F3D2E] sm:text-5xl lg:text-[56px]">
            {about.title}
            {about.accent && <span className="block text-[#A8843F]">{about.accent}</span>}
          </h2>
          {about.paragraphs.map((p, i) => (
            <p key={i} className={`${i === 0 ? "mt-7" : "mt-4"} max-w-xl text-[17px] leading-relaxed text-body`}>
              {p}
            </p>
          ))}

          {about.stats.length > 0 && <dl className="mt-12 grid max-w-xl grid-cols-2 gap-4">
            {about.stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#0F3D2E]/[0.07] bg-white/80 px-6 py-6 shadow-[0_12px_30px_-18px_rgb(15_61_46/0.25)] backdrop-blur-sm"
              >
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <p className="text-[44px] leading-none font-extrabold tracking-[-0.04em] text-[#0F3D2E] sm:text-[52px]">
                    <AnimatedNumber value={stat.value} />
                    <span className="text-[#A8843F]">{stat.suffix}</span>
                  </p>
                  <p className="mt-3 text-sm font-medium text-body">{stat.label}</p>
                </dd>
              </div>
            ))}
          </dl>}
        </Reveal>

        {/* photo (right) */}
        <Reveal delay={0.1} className="order-1 lg:order-2 lg:col-span-5 lg:col-start-8">
          <div className="relative isolate">
            <div aria-hidden className="absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(closest-side,rgb(197_160_89/0.18),transparent)]" />
            <Photo
              photo={{ ...PHOTOS.craft, src: about.imageUrl || null }}
              className="aspect-[4/5] rounded-[28px] shadow-[0_30px_60px_-30px_rgb(15_61_46/0.45)] ring-1 ring-[#0F3D2E]/[0.06]"
              sizes="(min-width: 1024px) 40vw, 100vw"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
