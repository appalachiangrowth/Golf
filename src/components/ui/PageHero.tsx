"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Photo from "./Photo";
import Button from "./Button";
import { ArrowRight } from "./Icons";
import type { PhotoDef } from "@/data/media";
import { cn } from "@/lib/format";

const ease = [0.22, 1, 0.36, 1] as const;

/** Small uppercase label with a gold hairline lead-in. */
export function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-[11px] font-semibold tracking-[0.24em] uppercase",
        light ? "text-champagne" : "text-emerald",
      )}
    >
      <span className={cn("h-px w-8", light ? "bg-champagne/60" : "bg-gold")} />
      {children}
    </p>
  );
}

interface PageHeroProps {
  eyebrow: string;
  title: string;
  accent?: string;
  subtext: string;
  cta?: { label: string; onClick: () => void };
  secondary?: React.ReactNode;
  photo?: PhotoDef;
  /** replaces the photo with custom content */
  aside?: React.ReactNode;
}

/** Editorial page header: copy on the left, a framed photograph on the right. */
export default function PageHero({ eyebrow, title, accent, subtext, cta, secondary, photo, aside }: PageHeroProps) {
  const hasVisual = !!(photo || aside);
  return (
    <section className="border-b border-line">
      <div
        className={cn(
          "mx-auto grid max-w-7xl gap-12 px-6 py-16 sm:px-8 lg:py-24",
          hasVisual && "lg:grid-cols-12 lg:items-center lg:gap-16",
        )}
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          className={cn(hasVisual ? "lg:col-span-6" : "max-w-3xl")}
        >
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="display mt-6 text-[44px] text-ink sm:text-6xl">
            {title}
            {accent && <span className="block text-forest italic">{accent}</span>}
          </h1>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-body">{subtext}</p>
          {(cta || secondary) && (
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
              {cta && (
                <Button size="lg" onClick={cta.onClick}>
                  {cta.label} <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              {secondary}
            </div>
          )}
        </motion.div>
        {hasVisual && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 0.1 }}
            className="lg:col-span-6"
          >
            {aside ?? (photo && <Photo photo={photo} priority className="aspect-[4/3] rounded-2xl" />)}
          </motion.div>
        )}
      </div>
    </section>
  );
}

/** Understated text link with an arrow. */
export function TextLink({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    "group inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-line decoration-1 underline-offset-[6px] transition hover:decoration-ink";
  const inner = (
    <>
      {children}
      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
