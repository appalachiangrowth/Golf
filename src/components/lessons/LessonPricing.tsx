"use client";

import Reveal from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/PageHero";
import { LESSON_GROUPS } from "@/data/lounge";
import { cn } from "@/lib/format";

/* The copy lives in LESSON_GROUPS exactly as published; these helpers only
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
  return (
    <Reveal delay={index * 0.06} className={className}>
      <article className="flex h-full flex-col rounded-2xl border border-line bg-paper p-8 sm:p-10">
        <div className="flex items-baseline justify-between">
          <h3 className="display text-[28px] text-ink">{title}</h3>
          <span className="text-xs tabular-nums text-mute">0{index + 1}</span>
        </div>
        <div className="mt-8 flex-1">{children}</div>
      </article>
    </Reveal>
  );
}

function SinglePrice({ line }: { line: string }) {
  const p = splitPrice(line);
  if (!p) return <p className="text-body">{line}</p>;
  return (
    <div>
      <p className="text-ink">
        <span className="display text-6xl">{p.price}</span>
        <span className="ml-2 text-sm text-mute">{p.unit}</span>
      </p>
      {p.note && <p className="mt-6 border-t border-line pt-5 text-sm text-body">{p.note}</p>}
    </div>
  );
}

export default function LessonPricing() {
  const [lessons, privatePkgs, group, fittings] = LESSON_GROUPS;

  return (
    <section id="pricing" className="scroll-mt-20 border-y border-line bg-mist/60 py-24">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <Reveal className="max-w-2xl">
          <Eyebrow>Pricing</Eyebrow>
          <h2 className="display mt-5 text-4xl text-ink sm:text-5xl">Lessons &amp; Club-Fittings</h2>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {lessons && (
            <Card index={0} title={lessons.title}>
              <SinglePrice line={lessons.lines[0]} />
            </Card>
          )}

          {privatePkgs && (
            <Card index={1} title={privatePkgs.title}>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-[11px] tracking-[0.18em] text-mute uppercase">
                    <th className="pb-3 font-medium">Package</th>
                    <th className="pb-3 font-medium">Total</th>
                    <th className="pb-3 text-right font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {privatePkgs.lines.map((line, i) => {
                    const cols = line.split(DASH);
                    const best = i === privatePkgs.lines.length - 1;
                    if (cols.length !== 3) {
                      return (
                        <tr key={line} className="border-b border-line last:border-0">
                          <td colSpan={3} className="py-4 text-body">{line}</td>
                        </tr>
                      );
                    }
                    return (
                      <tr key={line} className="border-b border-line last:border-0">
                        <td className="py-4 text-ink">
                          {cols[0]}
                          {best && (
                            <span className="ml-3 rounded-full bg-champagne px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-forest uppercase">
                              Best value
                            </span>
                          )}
                        </td>
                        <td className="py-4 font-semibold text-ink tabular-nums">{cols[1]}</td>
                        <td className="py-4 text-right text-body tabular-nums">{cols[2]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}

          {group && (
            <Card index={2} title={group.title}>
              <SinglePrice line={group.lines[0]} />
            </Card>
          )}

          {fittings && (
            <Card index={3} title={fittings.title}>
              <ul>
                {fittings.lines.map((line) => {
                  const cols = line.split(DASH);
                  const hasPrice = cols.length === 2;
                  return (
                    <li
                      key={line}
                      className={cn(
                        "flex items-baseline justify-between gap-6 border-b border-line py-4 text-sm last:border-0",
                        !hasPrice && "text-body",
                      )}
                    >
                      {hasPrice ? (
                        <>
                          <span className="text-ink">{cols[1]}</span>
                          <span className="font-semibold text-ink tabular-nums">{cols[0]}</span>
                        </>
                      ) : (
                        <span>{line}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
