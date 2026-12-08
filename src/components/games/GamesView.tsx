"use client";

import PageHero, { Eyebrow, TextLink } from "@/components/ui/PageHero";
import Reveal from "@/components/ui/Reveal";
import Button from "@/components/ui/Button";
import Photo from "@/components/ui/Photo";
import { Check, Clock, Flag, Ticket, Users } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { PHOTOS, type PhotoDef } from "@/data/media";
import { currency } from "@/lib/format";

const ROOM_PHOTOS: PhotoDef[] = [PHOTOS.room1, PHOTOS.room2, PHOTOS.room3];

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
      <PageHero
        eyebrow="Games"
        title={GAMES_COPY.heroTitle}
        accent={GAMES_COPY.heroAccent}
        subtext={GAMES_COPY.intro}
        cta={{ label: content.brand.ctaLabel, onClick: () => openBooking() }}
        secondary={<TextLink onClick={() => document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" })}>Compare rooms</TextLink>}
        photo={PHOTOS.games}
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
      <section id="rooms" className="scroll-mt-20 py-24">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <Reveal className="max-w-2xl">
            <Eyebrow>Simulator Rooms</Eyebrow>
            <h2 className="display mt-5 text-4xl text-ink sm:text-5xl">{GAMES_COPY.introTitle}</h2>
          </Reveal>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {BAYS.map((room, i) => (
              <Reveal key={room.id} delay={i * 0.07}>
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper transition-shadow duration-300 hover:shadow-lift">
                  <div className="overflow-hidden">
                    <Photo
                      photo={{ ...ROOM_PHOTOS[i % ROOM_PHOTOS.length], src: room.imageUrl }}
                      className="aspect-[4/3] transition-transform duration-700 group-hover:scale-[1.03]"
                      sizes="(min-width: 1024px) 33vw, 100vw"
                      width={1200}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-8">
                    <p className="text-xs tabular-nums text-mute">Room 0{i + 1}</p>
                    <h3 className="display mt-2 text-[28px] text-ink">{room.name}</h3>
                    {room.description && <p className="mt-3 text-sm leading-relaxed text-body">{room.description}</p>}

                    <div className="mt-6 flex items-end justify-between border-b border-line pb-6">
                      <p className="text-ink">
                        <span className="display text-5xl">{currency(room.hourlyRate)}</span>
                        <span className="ml-1.5 text-sm text-mute">/ per hour</span>
                        {room.peakRate !== null && room.peakRate !== room.hourlyRate && (
                          <span className="mt-1 block text-xs text-mute">
                            {currency(room.peakRate)} / hr at peak times
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 text-sm text-body">
                        <Users className="h-4 w-4 text-mute" />
                        {room.capacity}
                      </p>
                    </div>

                    <p className="mt-6 text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">What&apos;s covered</p>
                    <ul className="mt-4 flex-1 space-y-3">
                      {room.features.map((f) => (
                        <li key={f} className="flex items-start gap-3 text-sm leading-relaxed text-body">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                          {f}
                        </li>
                      ))}
                    </ul>

                    <Button variant="dark" size="lg" className="mt-8 w-full" onClick={() => openBooking(room.id)}>
                      Book Room
                    </Button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
