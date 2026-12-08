"use client";

import Reveal from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/PageHero";
import { useSite } from "@/context/SiteContext";
import { cn } from "@/lib/format";
import { ClubsCrossed, Golfer, Layers, Users } from "@/components/ui/Icons";

type IconC = (p: React.SVGProps<SVGSVGElement>) => React.ReactElement;

/** Icon picked from the group title, so groups added in the Admin Panel get one too. */
function groupIcon(title: string): IconC {
  if (/fit/i.test(title)) return ClubsCrossed;
  if (/group|golfers|team/i.test(title)) return Users;
  if (/package|bundle|hours/i.test(title)) return Layers;
  return Golfer;
}

/* The copy lives in the lessons content (Admin → Lessons); these helpers only
   split each line into columns for display, and fall back to the raw line. */

const DASH = " – ";

function splitPrice(line: string): { price: string; unit: string; note?: string } | null {
  // "$100 = 1Hr *Ask about discounted junior rates"
  const eq = line.match(/^(\$[\d,]+)\s*=\s*(\S+)\s*(\*.*)?$/);
  if (eq) return { price: eq[1], unit: eq[2].replace(/Hr$/i, " Hr"), note: eq[3] };
  // "$80 per Hour per Golfer (2 hour minimum)"
  const per = line.match(/^(\$[\d,]+)\s+(.*?)\s*(\(.*\))?$/);
  if (per) return { price: per[1], unit: per[2], note: per[3] };
  return null;
}

function Card({ index, title, children, className }: { index: number; title: string; children: React.ReactNode; className?: string }) {
  const Icon = groupIcon(title);
  return (
    <Reveal delay={index * 0.06} className={className}>
      <article className="card-lift group flex h-full flex-col rounded-[24px] border border-black/[0.06] bg-white px-6 py-5 shadow-[0_14px_34px_-24px_rgb(17_24_39/0.35)] sm:px-7">
        <div className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-black/[0.04] bg-mist text-ink transition-all duration-300 group-hover:scale-105 group-hover:bg-tint group-hover:text-forest">
            <Icon className="h-[22px] w-[22px]" strokeWidth={1.7} />
          </span>
          <h3 className="min-w-0 flex-1 text-[20px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[22px]">{title}</h3>
          <span className="shrink-0 rounded-xl border border-black/[0.04] bg-mist px-2.5 py-1 text-[13px] font-semibold tabular-nums text-ink">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>
        <div className="mt-3 flex-1">{children}</div>
      </article>
    </Reveal>
  );
}

function SinglePrice({ line }: { line: string }) {
  const p = splitPrice(line);
  if (!p) return <p className="text-body">{line}</p>;
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3 text-ink">
        <span className="text-[46px] leading-none font-extrabold tracking-[-0.04em] sm:text-[50px]">{p.price}</span>
        <span className="text-[16px] text-mute sm:text-[17px]">/ {p.unit.replace(/^\//, "").trim()}</span>
      </p>
      {p.note && <p className="mt-4 border-t border-line pt-3 text-[15px] text-body">{p.note}</p>}
    </div>
  );
}

function TableGroup({ lines }: { lines: string[] }) {
  return (
    <table className="w-full text-left text-[15px]">
      <thead>
        <tr className="border-b border-line text-[11.5px] tracking-[0.16em] text-mute uppercase">
          <th className="pb-2 font-semibold">Package</th>
          <th className="pb-2 font-semibold">Total</th>
          <th className="pb-2 text-right font-semibold">Rate</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line, i) => {
          const cols = line.split(DASH);
          const best = i === lines.length - 1 && lines.length > 1;
          if (cols.length !== 3) {
            return (
              <tr key={line} className="border-b border-line last:border-0">
                <td colSpan={3} className="py-3 text-body">
                  {line}
                </td>
              </tr>
            );
          }
          return (
            <tr key={line} className="border-b border-line last:border-0">
              <td className="py-2 text-ink">
                <span className="whitespace-nowrap">{cols[0]}</span>
                {best && (
                  <span className="ml-3 rounded-full bg-tint px-2.5 py-1 text-[10.5px] font-bold tracking-[0.06em] whitespace-nowrap text-forest uppercase">
                    Best value
                  </span>
                )}
              </td>
              <td className="py-2 font-bold text-ink tabular-nums">{cols[1]}</td>
              <td className="py-2 text-right whitespace-nowrap text-body tabular-nums">{cols[2]}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ListGroup({ lines }: { lines: string[] }) {
  return (
    <ul>
      {lines.map((line) => {
        const cols = line.split(DASH);
        const hasPrice = cols.length === 2;
        return (
          <li
            key={line}
            className={cn(
              "flex items-baseline justify-between gap-6 text-[15.5px]",
              hasPrice ? "border-b border-line py-2.5" : "pt-3 text-[14.5px] text-body",
            )}
          >
            {hasPrice ? (
              <>
                <span className="text-ink">{cols[1]}</span>
                <span className="font-bold text-ink tabular-nums">{cols[0]}</span>
              </>
            ) : (
              <span>{line}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Price groups edited in Admin → Lessons. Layout adapts to each group's lines. */
export default function LessonPricing() {
  const groups = useSite().content.lessons.groups;
  if (!groups.length) return null;

  return (
    <section id="pricing" className="scroll-mt-16 border-y border-line bg-mist/60 py-8 lg:py-9">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <Reveal className="max-w-2xl">
          <Eyebrow>Pricing</Eyebrow>
          <h2 className="mt-2 text-[30px] leading-tight font-extrabold tracking-[-0.035em] text-ink sm:text-[36px]">Lessons &amp; Club-Fittings</h2>
        </Reveal>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {groups.map((g, i) => (
            <Card key={`${g.title}-${i}`} index={i} title={g.title}>
              {g.lines.length === 1 ? (
                <SinglePrice line={g.lines[0]} />
              ) : g.lines.every((l) => l.split(DASH).length === 3) ? (
                <TableGroup lines={g.lines} />
              ) : (
                <ListGroup lines={g.lines} />
              )}
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
