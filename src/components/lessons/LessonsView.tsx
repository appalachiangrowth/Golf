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
        photo={PHOTOS.lessonsHero}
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
        photo={PHOTOS.lessonsHero}
        headingLevel={2}
      />

      {/* Game Analysis */}
      <section className="py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <Eyebrow>Game Analysis</Eyebrow>
              <h2 className="display mt-6 text-4xl text-ink sm:text-5xl">{LESSONS_COPY.analysisTitle}</h2>
            </Reveal>
            <Reveal delay={0.08} className="space-y-6 text-[17px] leading-relaxed text-body lg:col-span-7 lg:pt-12">
              <p>{LESSONS_COPY.analysisP1}</p>
              <p>{LESSONS_COPY.analysisP2}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="mt-16">
            <Photo photo={PHOTOS.analysis} className="aspect-[16/9] rounded-2xl sm:aspect-[21/9]" sizes="100vw" width={2000} />
          </Reveal>
        </div>
      </section>

      <LessonPricing />
      <LessonBookingForm />
    </>
  );
}
