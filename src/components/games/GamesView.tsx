"use client";

import { Eyebrow } from "@/components/ui/PageHero";
import PageBanner from "@/components/ui/PageBanner";
import GamesHero from "./GamesHero";
import RoomCard from "./RoomCard";
import Reveal from "@/components/ui/Reveal";
import { Clock, Flag, Ticket } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { PHOTOS, ROOM_CARD_PHOTOS, type PhotoDef } from "@/data/media";
import { currency } from "@/lib/format";

const ROOM_PHOTOS: PhotoDef[] = ROOM_CARD_PHOTOS;

export default function GamesView() {
  const { openBooking } = useLounge();
  const { bays: BAYS, content, clubRentalText, pricing } = useSite();
  const GAMES_COPY = content.games;
  const INFO = [
    { Icon: Clock, label: "Extra time", text: GAMES_COPY.extraTime },
    { Icon: Flag, label: `Club rental · ${currency(pricing.clubRentalFee)}`, text: clubRentalText },
    { Icon: Ticket, label: "Cancellation", text: content.policies.cancellation },
  ].filter((x) => x.text);

  return (
    <>
      <PageBanner
        title="Play, Practice & Compete"
        photo={PHOTOS.gamesHero}
        secondary={{ label: "Compare Rooms", onClick: () => document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" }) }}
        cta={{ label: content.brand.ctaLabel || "Book Activity", onClick: () => openBooking() }}
      />

      <GamesHero
        title={GAMES_COPY.heroTitle}
        accent={GAMES_COPY.heroAccent}
        intro={GAMES_COPY.intro}
        ctaLabel={content.brand.ctaLabel || "Book Activity"}
        onBook={() => openBooking()}
        onCompare={() => document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" })}
      />

      {/* Info bar */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto grid max-w-7xl divide-y divide-line px-6 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
          {INFO.map(({ Icon, label, text }) => (
            <div key={label} className="flex gap-4 py-7 md:px-8 md:first:pl-0 md:last:pr-0">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">{label}</p>
                <p className="mt-2 text-sm leading-relaxed text-body">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rooms */}
      <section id="rooms" className="scroll-mt-20 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <Reveal className="max-w-2xl">
            <Eyebrow>Simulator Rooms</Eyebrow>
            <h2 className="display mt-5 text-4xl text-ink sm:text-5xl">{GAMES_COPY.introTitle}</h2>
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {BAYS.map((room, i) => (
              <Reveal key={room.id} delay={i * 0.08} className="h-full">
                <RoomCard
                  room={room}
                  index={i}
                  photo={{ ...ROOM_PHOTOS[i % ROOM_PHOTOS.length], ...(room.imageUrl ? { src: room.imageUrl } : {}) }}
                  onBook={() => openBooking(room.id)}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
