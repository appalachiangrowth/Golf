"use client";

import { useRef } from "react";
import { useLounge } from "@/context/LoungeContext";
import HomeHero from "./HomeHero";
import FeatureStrip from "./FeatureStrip";
import ExperienceSection from "./ExperienceSection";
import BayShowcase from "./BayShowcase";
import VisitSection from "./VisitSection";
import ScrollGolfBall from "./ScrollGolfBall";

export default function HomeView() {
  const { openBooking } = useLounge();
  // the sections the golf ball rolls alongside: everything between the hero and the footer
  const trackRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <HomeHero onBook={() => openBooking()} />
      <div ref={trackRef} className="relative">
        <ScrollGolfBall track={trackRef} />
        <FeatureStrip />
        <BayShowcase onBook={(room) => openBooking(room)} />
        <ExperienceSection />
        <VisitSection />
      </div>
    </>
  );
}
