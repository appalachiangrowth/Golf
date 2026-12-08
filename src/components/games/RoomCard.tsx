"use client";

import { useId } from "react";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Check, Gamepad } from "@/components/ui/Icons";
import type { PhotoDef } from "@/data/media";
import { currency } from "@/lib/format";
import type { Bay } from "@/types/lounge";

/** Curved diagonal edge between the copy and the photo (objectBoundingBox units). */
const EDGE = "M0.3,0 L1,0 L1,1 L0,1 C0.09,0.72 0.17,0.36 0.3,0 Z";

/** One simulator room: details on a soft green panel, photo on the right behind a curved edge. */
export default function RoomCard({ room, index, photo, onBook }: { room: Bay; index: number; photo: PhotoDef; onBook: () => void }) {
  const uid = useId().replace(/:/g, "");
  const label = /^room\b/i.test(room.name) ? `Simulator ${room.name}` : room.name;
  const perks = [room.capacity, ...room.features]
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((q) => q.trim().toLowerCase() === p.trim().toLowerCase()) === i)
    .slice(0, 4);
  const peak = room.peakRate !== null && room.peakRate !== room.hourlyRate ? room.peakRate : null;

  return (
    <article className="group card-lift relative isolate overflow-hidden rounded-[32px] border border-black/[0.05] bg-[linear-gradient(115deg,#eef8ec_0%,#f7fbf6_45%,#ffffff_100%)] shadow-[0_24px_50px_-30px_rgb(10_94_15/0.45)] md:min-h-[360px]">
      <svg aria-hidden className="absolute h-0 w-0">
        <clipPath id={`edge-${uid}`} clipPathUnits="objectBoundingBox">
          <path d={EDGE} />
        </clipPath>
      </svg>

      {/* photo — full width on phones, curved right-hand panel from tablet up */}
      <div className="relative h-56 sm:h-72 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[58%]">
        {/* soft lime band that follows the curve */}
        <div
          aria-hidden
          className="absolute inset-0 hidden -translate-x-6 bg-gradient-to-b from-[#d4f2b8] to-[#b9e79a] md:block"
          style={{ clipPath: `url(#edge-${uid})` }}
        />
        <div className="absolute inset-0 md:[clip-path:var(--edge)]" style={{ ["--edge" as string]: `url(#edge-${uid})` }}>
          <Photo
            photo={photo}
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            sizes="(min-width: 768px) 55vw, 100vw"
            width={1400}
          />
        </div>
      </div>

      {/* details */}
      <div className="relative flex flex-col p-7 sm:p-9 md:w-[47%] md:py-10 md:pr-4 md:pl-11">
        <p className="flex items-center gap-3.5 text-[13px] font-semibold tracking-[0.24em] text-forest uppercase sm:text-[14px]">
          <Gamepad className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.9} />
          {label}
        </p>
        <h3 className="mt-3 text-[30px] leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[36px]">{label}</h3>

        <p className="mt-2 flex items-baseline gap-2">
          <span className="bg-gradient-to-b from-emerald to-forest-soft bg-clip-text text-[56px] leading-none font-extrabold tracking-[-0.04em] text-transparent sm:text-[64px]">
            {currency(room.hourlyRate)}
          </span>
          <span className="text-[19px] font-medium text-ink sm:text-[22px]">/ per hour</span>
        </p>
        {peak !== null && <p className="mt-1.5 text-[13px] text-mute">{currency(peak)} / hr at peak times</p>}

        <ul className="mt-5 space-y-2">
          {perks.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[16px] text-ink sm:text-[17px]">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-forest" strokeWidth={2.6} />
              {p}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onBook}
          aria-label={`Book ${room.name}`}
          className="press group/btn mt-7 inline-flex h-14 w-fit items-center gap-3 rounded-full bg-gradient-to-b from-emerald to-forest-soft px-9 text-[17px] font-bold text-white shadow-[0_14px_28px_-12px_rgb(14_124_20/0.7)] outline-none hover:-translate-y-0.5 hover:shadow-[0_18px_32px_-12px_rgb(14_124_20/0.8)] focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2"
        >
          Book Now
          <ArrowRight className="h-5 w-5 group-hover/btn:translate-x-1" strokeWidth={2.4} />
        </button>
        <span className="sr-only">Room {index + 1}</span>
      </div>
    </article>
  );
}
