"use client";

import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Calendar, Chart, Crown } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import type { PhotoDef } from "@/data/media";
import { cn } from "@/lib/format";

const CARD_META: {
  Icon: typeof Calendar;
  photo: PhotoDef;
  outline?: boolean;
  memberCard?: boolean;
}[] = [
  { Icon: Calendar, photo: { id: "", src: "/images/highlight-game-on.jpg", alt: "Golfer swinging in a simulator room with shot stats on the screen", position: "30% 40%" } },
  { Icon: Chart, photo: { id: "", src: "/images/highlight-master-swing.jpg", alt: "Coach adjusting a golfer's swing in front of the simulator", position: "42% 35%" }, outline: true },
  { Icon: Crown, photo: { id: "", src: "/images/highlight-member.jpg", alt: "Member sign on a table in the simulator lounge", position: "22% 82%" } },
];

/** Small tilted member card layered over the third photo. */
function MemberCardOverlay() {
  const { brand } = useSite().content;
  return (
    <div className="absolute top-[18%] right-[10%] w-[46%] rotate-[-8deg] transition-transform duration-700 group-hover:rotate-[-5deg]">
      <div className="aspect-[1.586/1] rounded-xl bg-[linear-gradient(135deg,#13961B_0%,#0E7C14_70%)] p-3 shadow-[0_18px_30px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/15">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <p className="px-1 text-[12px] leading-tight font-extrabold tracking-[0.06em] text-[#efe6d2] uppercase">{brand.name}</p>
          <p className="mt-0.5 text-[6.5px] font-semibold tracking-[0.3em] text-[#efe6d2]/70">INDOOR GOLF</p>
          <p className="mt-2 text-[8px] font-semibold tracking-[0.35em] text-white/90">MEMBER</p>
        </div>
      </div>
    </div>
  );
}

/** Soft green swoosh in the bottom-right corner of each card. */
function CornerWave() {
  return (
    <svg aria-hidden viewBox="0 0 200 120" className="pointer-events-none absolute right-0 bottom-0 w-40 sm:w-48" preserveAspectRatio="none">
      <path d="M200 20 C150 40 110 90 20 120 L200 120Z" fill="#13961B" opacity="0.10" />
      <path d="M200 55 C165 70 130 100 80 120 L200 120Z" fill="#13961B" opacity="0.08" />
    </svg>
  );
}

/** "Why choose …": highlight cards edited in Admin → About & Highlights. */
export default function FeatureStrip() {
  const { highlights } = useSite().content;
  return (
    <section className="relative overflow-hidden bg-paper py-24 lg:py-28">
      {/* soft green atmosphere */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgb(14_124_20/0.08)_0%,transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgb(47_107_79/0.08)_0%,transparent_65%)]" />

      <div className="relative z-[2] mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-6xl text-center">
          <p className="flex items-center justify-center gap-4 text-xs font-semibold tracking-[0.26em] text-[#0A5E0F] uppercase">
            <span className="h-[2px] w-10 rounded-full bg-forest sm:w-16" />
            {highlights.eyebrow}
            <span className="h-[2px] w-10 rounded-full bg-forest sm:w-16" />
          </p>
          <h2 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-[#0E7C14] sm:text-[42px] xl:text-[48px]">
            {highlights.title} {highlights.accent && <span className="text-forest">{highlights.accent}</span>}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-body sm:text-[17px]">
            {highlights.intro}
          </p>
        </Reveal>

        <div className="mx-auto mt-14 grid max-w-xl gap-7 lg:max-w-none lg:grid-cols-3">
          {highlights.cards.map(({ title, text, href, cta }, i) => {
            const meta = CARD_META[i % CARD_META.length];
            const { Icon } = meta;
            return (
              <Reveal key={title} delay={i * 0.08} className="relative">
                <div aria-hidden className="pointer-events-none absolute inset-x-8 -bottom-4 h-10 rounded-full bg-[#0E7C14]/20 blur-2xl" />
                <Link
                  href={href}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-[#0E7C14]/[0.06] bg-white shadow-[0_1px_2px_rgb(10_94_15/0.04),0_8px_16px_-6px_rgb(10_94_15/0.08),0_24px_48px_-12px_rgb(10_94_15/0.18),0_40px_80px_-30px_rgb(14_124_20/0.16)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_1px_2px_rgb(10_94_15/0.05),0_12px_24px_-8px_rgb(10_94_15/0.12),0_36px_64px_-16px_rgb(10_94_15/0.26),0_56px_100px_-36px_rgb(14_124_20/0.25)] focus-visible:ring-2 focus-visible:ring-[#0E7C14]/40 focus-visible:outline-none"
                >
                  {/* photo with curved lower edge */}
                  <div className="relative h-56 overflow-hidden bg-white sm:h-60">
                    {/* the photo stops 12px above the edge (hidden under the white curve anyway) so no sliver of it
                        can bleed through as a hairline at 125%/150% display scaling */}
                    <div className="absolute inset-x-0 top-0 bottom-3 transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                      <Photo photo={meta.photo} className="h-full w-full" sizes="(min-width: 1024px) 33vw, 100vw" width={1200} />
                    </div>
                    <div className="absolute inset-x-0 top-0 bottom-3 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                    {meta.memberCard && <MemberCardOverlay />}
                    {/* white curve — overlaps the photo edge by a few px so no hairline shows at 125%/150% display scaling */}
                    <svg aria-hidden viewBox="0 0 400 64" preserveAspectRatio="none" className="absolute -inset-x-px -bottom-1 h-[52px] w-[calc(100%+2px)]">
                      <path d="M0 64 L0 34 C90 48 210 50 400 0 L400 64Z" fill="#ffffff" />
                    </svg>
                  </div>

                  {/* icon badge overlapping the photo */}
                  <span className="relative z-10 -mt-12 ml-7 grid h-[68px] w-[68px] place-items-center rounded-full border-2 border-forest/20 bg-tint text-forest shadow-[0_8px_20px_-8px_rgb(10_94_15/0.35)] ring-4 ring-white transition-transform duration-500 group-hover:scale-105">
                    <Icon className="h-7 w-7" />
                  </span>

                  <div className="relative flex flex-1 flex-col px-7 pt-5 pb-8">
                    <h3 className="text-[26px] leading-tight font-extrabold tracking-[-0.025em] text-[#0E7C14]">{title}</h3>
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-body">{text}</p>
                    <span
                      className={cn(
                        "relative z-10 mt-7 inline-flex w-fit items-center gap-2.5 rounded-full px-6 py-3 text-[15px] font-semibold transition-all duration-300",
                        meta.outline
                          ? "border-[1.5px] border-[#0A5E0F] text-[#0E7C14] group-hover:bg-[#0A5E0F] group-hover:text-white"
                          : "bg-[#0A5E0F] text-white group-hover:bg-[#0E7C14]",
                      )}
                    >
                      {cta}
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                    <CornerWave />
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
