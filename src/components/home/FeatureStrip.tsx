"use client";

import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Calendar, Chart, Crown } from "@/components/ui/Icons";
import { HOME_CARDS } from "@/data/lounge";
import { PHOTOS, type PhotoDef } from "@/data/media";
import { cn } from "@/lib/format";

const CARD_META: {
  Icon: typeof Calendar;
  photo: PhotoDef;
  cta: string;
  outline?: boolean;
  memberCard?: boolean;
}[] = [
  { Icon: Calendar, photo: PHOTOS.homeHero, cta: "Book a Room" },
  { Icon: Chart, photo: PHOTOS.analysis, cta: "Explore Lessons", outline: true },
  { Icon: Crown, photo: PHOTOS.room1, cta: "View Membership", memberCard: true },
];

/** Small tilted Lucky Shot member card layered over the third photo. */
function MemberCardOverlay() {
  return (
    <div className="absolute top-[18%] right-[10%] w-[46%] rotate-[-8deg] transition-transform duration-700 group-hover:rotate-[-5deg]">
      <div className="aspect-[1.586/1] rounded-xl bg-[linear-gradient(135deg,#1f6b3a_0%,#0f2e1d_70%)] p-3 shadow-[0_18px_30px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/15">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <p className="text-[13px] font-extrabold tracking-[0.06em] text-[#efe6d2]">LUCKY SHOT</p>
          <p className="mt-0.5 text-[6.5px] font-semibold tracking-[0.3em] text-[#efe6d2]/70">INDOOR GOLF</p>
          <p className="mt-2 text-[8px] font-semibold tracking-[0.35em] text-[#d6b56d]">MEMBER</p>
        </div>
      </div>
    </div>
  );
}

/** Soft lime swoosh in the bottom-right corner of each card. */
function CornerWave() {
  return (
    <svg aria-hidden viewBox="0 0 200 120" className="pointer-events-none absolute right-0 bottom-0 w-40 sm:w-48" preserveAspectRatio="none">
      <path d="M200 20 C150 40 110 90 20 120 L200 120Z" fill="#9BE61C" opacity="0.16" />
      <path d="M200 55 C165 70 130 100 80 120 L200 120Z" fill="#65B818" opacity="0.14" />
    </svg>
  );
}

/** "Why choose Lucky Shot": Game On / Master Your Swing / Become A Member. */
export default function FeatureStrip() {
  return (
    <section className="relative overflow-hidden bg-paper py-24 lg:py-28">
      {/* soft green atmosphere */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgb(155_230_28/0.14)_0%,transparent_65%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgb(47_107_79/0.08)_0%,transparent_65%)]" />

      <div className="relative z-[2] mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-6xl text-center">
          <p className="flex items-center justify-center gap-4 text-xs font-semibold tracking-[0.26em] text-[#143D22] uppercase">
            <span className="h-[2px] w-10 rounded-full bg-[#65B818] sm:w-16" />
            Why Choose Lucky Shot
            <span className="h-[2px] w-10 rounded-full bg-[#65B818] sm:w-16" />
          </p>
          <h2 className="mt-5 text-[34px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-[#0F2E1D] sm:text-[42px] xl:text-[48px]">
            A Better Way to <span className="text-[#65B818]">Play, Practice, and Improve</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-body sm:text-[17px]">
            From flexible simulator booking to expert lessons and exclusive memberships, Lucky Shot gives you everything you need to enjoy the game year-round.
          </p>
        </Reveal>

        <div className="mx-auto mt-14 grid max-w-xl gap-7 lg:max-w-none lg:grid-cols-3">
          {HOME_CARDS.map(({ title, text, href }, i) => {
            const meta = CARD_META[i] ?? CARD_META[0];
            const { Icon } = meta;
            return (
              <Reveal key={title} delay={i * 0.08} className="relative">
                <div aria-hidden className="pointer-events-none absolute inset-x-8 -bottom-4 h-10 rounded-full bg-[#0F2E1D]/20 blur-2xl" />
                <Link
                  href={href}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-[#0F2E1D]/[0.06] bg-white shadow-[0_1px_2px_rgb(15_46_29/0.04),0_8px_16px_-6px_rgb(15_46_29/0.08),0_24px_48px_-12px_rgb(15_46_29/0.18),0_40px_80px_-30px_rgb(101_184_24/0.22)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_1px_2px_rgb(15_46_29/0.05),0_12px_24px_-8px_rgb(15_46_29/0.12),0_36px_64px_-16px_rgb(15_46_29/0.26),0_56px_100px_-36px_rgb(101_184_24/0.35)] focus-visible:ring-2 focus-visible:ring-[#65B818]/50 focus-visible:outline-none"
                >
                  {/* photo with curved lower edge */}
                  <div className="relative h-56 overflow-hidden sm:h-60">
                    <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.06]">
                      <Photo photo={meta.photo} className="h-full w-full" sizes="(min-width: 1024px) 33vw, 100vw" width={1200} />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                    {meta.memberCard && <MemberCardOverlay />}
                    <svg aria-hidden viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-12 w-full">
                      <path d="M0 60 L0 34 C90 58 210 60 400 0 L400 60Z" fill="#ffffff" />
                    </svg>
                  </div>

                  {/* icon badge overlapping the photo */}
                  <span className="relative z-10 -mt-12 ml-7 grid h-[68px] w-[68px] place-items-center rounded-full border-2 border-[#65B818]/35 bg-[#F1FADF] text-[#1B4D2B] shadow-[0_8px_20px_-8px_rgb(15_46_29/0.35)] ring-4 ring-white transition-transform duration-500 group-hover:scale-105">
                    <Icon className="h-7 w-7" />
                  </span>

                  <div className="relative flex flex-1 flex-col px-7 pt-5 pb-8">
                    <h3 className="text-[26px] leading-tight font-extrabold tracking-[-0.025em] text-[#0F2E1D]">{title}</h3>
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-body">{text}</p>
                    <span
                      className={cn(
                        "relative z-10 mt-7 inline-flex w-fit items-center gap-2.5 rounded-full px-6 py-3 text-[15px] font-semibold transition-all duration-300",
                        meta.outline
                          ? "border-[1.5px] border-[#1B4D2B] text-[#0F2E1D] group-hover:bg-[#1B4D2B] group-hover:text-white"
                          : "bg-[#1B4D2B] text-white group-hover:bg-[#0F2E1D]",
                      )}
                    >
                      {meta.cta}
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
