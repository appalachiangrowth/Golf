"use client";

import PageHero, { Eyebrow, TextLink } from "@/components/ui/PageHero";
import PageBanner from "@/components/ui/PageBanner";
import { useLounge } from "@/context/LoungeContext";
import Reveal from "@/components/ui/Reveal";
import Photo from "@/components/ui/Photo";
import { useSite } from "@/context/SiteContext";
import { PHOTOS } from "@/data/media";
import LessonPricing from "./LessonPricing";
import LessonBookingForm from "./LessonBookingForm";

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export default function LessonsView() {
  const { content } = useSite();
  const { openBooking } = useLounge();
  const BRAND = content.brand;
  const LESSONS_COPY = content.lessons;
  return (
    <>
      <PageBanner
        title={`Swing into Wisdom ${LESSONS_COPY.heroAccent || "with Our Lessons"}`.trim()}
        photo={PHOTOS.lessonsHero2}
        secondary={{ label: "View Pricing", onClick: () => scrollTo("pricing") }}
        cta={{ label: BRAND.ctaLabel || "Book Activity", onClick: () => openBooking() }}
      />

      <PageHero
        eyebrow="Lessons"
        title="Improve Your Game"
        accent={LESSONS_COPY.heroAccent}
        subtext="A PGA Professional will break down your game from tee to green to help diagnose areas that need improvement."
        cta={{ label: BRAND.ctaLabel, onClick: () => scrollTo("book-lesson") }}
        secondary={<TextLink onClick={() => scrollTo("pricing")}>View pricing</TextLink>}
        photo={PHOTOS.lessonsImprove}
        headingLevel={2}
      />

      {/* Game Analysis */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 sm:px-8 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <Reveal>
              <Eyebrow>Game Analysis</Eyebrow>
              <h2 className="display mt-6 text-4xl text-ink sm:text-5xl">{LESSONS_COPY.analysisTitle}</h2>
            </Reveal>
            <Reveal delay={0.08} className="mt-7 space-y-5 text-[17px] leading-relaxed text-body">
              <p>{LESSONS_COPY.analysisP1}</p>
              <p>{LESSONS_COPY.analysisP2}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:col-span-6">
            <Photo
              photo={PHOTOS.lessonsMainBanner}
              className="mx-auto aspect-square w-full max-w-[560px] rounded-[28px] shadow-[0_30px_60px_-30px_rgb(10_94_15/0.45)] ring-1 ring-black/5"
              sizes="(min-width: 1024px) 560px, 100vw"
            />
          </Reveal>
        </div>
      </section>

      <LessonPricing />
      <LessonBookingForm />
    </>
  );
}
