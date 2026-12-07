"use client";

import { useLounge } from "@/context/LoungeContext";
import HomeHero from "./HomeHero";
import AmbientGolfBalls from "./AmbientGolfBalls";
import FeatureStrip from "./FeatureStrip";
import ExperienceSection from "./ExperienceSection";
import BayShowcase from "./BayShowcase";

export default function HomeView() {
  const { openBooking } = useLounge();

  return (
    <>
      <AmbientGolfBalls />
      <HomeHero onBook={() => openBooking()} />
      <FeatureStrip />
      <BayShowcase onBook={(room) => openBooking(room)} />
      <ExperienceSection />
    </>
  );
}
