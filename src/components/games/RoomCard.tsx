"use client";

import { useId } from "react";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Check, Gamepad } from "@/components/ui/Icons";
import type { PhotoDef } from "@/data/media";
import { currency } from "@/lib/format";
import type { Bay } from "@/types/lounge";

/** Curved diagonal edge between the copy and the photo (objectBoundingBox units). */
const EDGE = "M0.34,0 L1,0 L1,1 L0,1 C0.1,0.72 0.19,0.36 0.34,0 Z";

/** One simulator room: details on a soft green panel, photo on the right behind a curved edge. */
export default function RoomCard({ room, index, photo, onBook }: { room: Bay; index: number; photo: PhotoDef; onBook: () => void }) {
  const uid = useId().replace(/:/g, "");
  const label = /^room\b/i.test(room.name) ? `Simulator ${room.name}` : room.name;
  const perks = [room.capacity, ...room.features]
    .filter(Boolean)
    .filter((p, i, all) => all.findIndex((q) => q.trim().toLowerCase() === p.trim().toLowerCase()) === i)
    // keep the card compact: short lines only (long notes stay in the booking flow)
    .filter((p) => p.length <= 28)
    .slice(0, 3);
  const peak = room.peakRate !== null && room.peakRate !== room.hourlyRate ? room.peakRate : null;

  return (
    <article className="group card-lift relative isolate flex h-full min-h-[300px] overflow-hidden rounded-[26px] border border-black/[0.05] bg-[linear-gradient(115deg,#eef8ec_0%,#f7fbf6_55%,#ffffff_100%)] shadow-[0_20px_44px_-28px_rgb(10_94_15/0.45)]">
      <svg aria-hidden className="absolute h-0 w-0">
        <clipPath id={`edge-${uid}`} clipPathUnits="objectBoundingBox">
          <path d={EDGE} />
        </clipPath>
      </svg>

      {/* photo on the right, behind a curved edge */}
      <div className="absolute inset-y-0 right-0 w-[46%]">
        <div
          aria-hidden
          className="absolute inset-0 -translate-x-3.5 bg-gradient-to-b from-[#d4f2b8] to-[#b9e79a]"
          style={{ clipPath: `url(#edge-${uid})` }}
        />
        <div className="absolute inset-0" style={{ clipPath: `url(#edge-${uid})` }}>
          <Photo
            photo={photo}
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            sizes="(min-width: 1024px) 220px, 50vw"
            width={800}
          />
        </div>
      </div>

      {/* details */}
      <div className="relative flex w-[60%] flex-col py-6 pr-2 pl-6 sm:pl-7">
        <p className="flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.2em] text-forest uppercase">
          <Gamepad className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.9} />
          <span className="truncate">{label}</span>
        </p>
        <h3 className="mt-2 text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-[21px]">{label}</h3>

        <p className="mt-2 flex items-baseline gap-1.5">
          <span className="bg-gradient-to-b from-emerald to-forest-soft bg-clip-text text-[40px] leading-none font-extrabold tracking-[-0.04em] text-transparent">
            {currency(room.hourlyRate)}
          </span>
          <span className="text-[14px] font-medium whitespace-nowrap text-ink">/ per hour</span>
        </p>
        {peak !== null && <p className="mt-1 text-[11.5px] text-mute">{currency(peak)} / hr at peak times</p>}

        <ul className="mt-3.5 flex-1 space-y-1.5">
          {perks.map((p) => (
            <li key={p} className="flex items-start gap-2 text-[14px] leading-snug text-ink">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" strokeWidth={2.6} />
              {p}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onBook}
          aria-label={`Book ${room.name}`}
          className="press group/btn mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-gradient-to-b from-emerald to-forest-soft px-6 text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_rgb(14_124_20/0.7)] outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2"
        >
          Book Now
          <ArrowRight className="h-4 w-4 group-hover/btn:translate-x-1" strokeWidth={2.4} />
        </button>
        <span className="sr-only">Room {index + 1}</span>
      </div>
    </article>
  );
}
