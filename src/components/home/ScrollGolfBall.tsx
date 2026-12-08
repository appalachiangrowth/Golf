"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useEffect, useMemo, useState, type RefObject } from "react";

/** Width of the content column (Tailwind max-w-7xl) and its side padding (sm:px-8). */
const CONTAINER = 1280;
const CONTAINER_PAD = 32;

/**
 * A crisp, dimpled golf ball that rolls down the right-hand margin of the home
 * page as you scroll — from just below the hero to the end of the FAQ / Plan
 * Your Visit section. It stays in the right-hand margin (or, on laptop widths,
 * hugs the right edge), so it never covers text or buttons. Hidden below 1024px.
 */
export default function ScrollGolfBall({ track }: { track: RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion();
  const [box, setBox] = useState<{ height: number; gutter: number } | null>(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const w = document.documentElement.clientWidth;
      const gutter = Math.max(0, (w - CONTAINER) / 2) + CONTAINER_PAD;
      setBox({ height: el.offsetHeight, gutter });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [track]);

  // 0 → 1 while the tracked sections pass the middle of the screen
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 60%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 22, mass: 0.35 });

  const gutter = box?.gutter ?? 0;
  // Wide screens: the ball rolls inside the empty margin beside the content.
  // Laptop widths (≈1024–1360px, e.g. 1280px at 150% Windows scaling) have almost no margin,
  // so a smaller ball hugs the right edge instead, overlapping only the cards' outer padding.
  const roomy = gutter >= 84;
  const size = roomy ? Math.round(Math.min(64, Math.max(44, gutter * 0.5))) : 40;
  const sway = roomy ? Math.max(0, (gutter - size) / 2 - 10) : 5;
  const left = roomy ? (gutter - size) / 2 : gutter - size - 8;
  const travel = Math.max(0, (box?.height ?? 0) - size - 80);

  const y = useTransform(progress, (v) => 24 + v * travel);
  const x = useTransform(progress, (v) => (reduce ? 0 : Math.sin(v * Math.PI * 6) * sway));
  const spin = useTransform(progress, (v) => (reduce ? 0 : v * 1440));
  // shadow follows the sway so the ball looks like it is rolling over a surface
  const shadowScale = useTransform(progress, (v) => (reduce ? 1 : 0.85 + 0.15 * Math.abs(Math.cos(v * Math.PI * 6))));

  if (!box) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden lg:block"
      style={{ width: gutter }}
    >
      <motion.div className="absolute top-0 will-change-transform" style={{ y, x, left, width: size, height: size }}>
        <motion.span
          className="absolute -bottom-2 left-1/2 h-2.5 -translate-x-1/2 rounded-[50%] bg-black/20 blur-[4px]"
          style={{ width: size * 0.8, scaleX: shadowScale }}
        />
        <GolfBallSvg size={size} spin={spin} />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Golf ball artwork                                                   */
/* ------------------------------------------------------------------ */

const R = 48; // ball radius inside a 100×100 viewBox

/** Dimples on a hex grid, foreshortened toward the edge so the ball reads as a sphere. */
function useDimples() {
  return useMemo(() => {
    const out: { x: number; y: number; rx: number; ry: number; angle: number; o: number }[] = [];
    const step = 7.2;
    for (let row = -8; row <= 8; row++) {
      for (let col = -8; col <= 8; col++) {
        const x = 50 + col * step + (row % 2 ? step / 2 : 0);
        const y = 50 + row * step * 0.866;
        const dx = x - 50, dy = y - 50;
        const d = Math.hypot(dx, dy);
        if (d > R - 2.2) continue;
        const t = d / R; // 0 centre → 1 edge
        const squash = Math.sqrt(Math.max(0.08, 1 - t * t));
        out.push({
          x,
          y,
          rx: 2.9 * squash, // shortened toward the centre-to-edge direction
          ry: 2.9,
          angle: (Math.atan2(dy, dx) * 180) / Math.PI,
          o: 0.55 + 0.45 * squash,
        });
      }
    }
    return out;
  }, []);
}

function GolfBallSvg({ size, spin }: { size: number; spin: ReturnType<typeof useTransform<number, number>> }) {
  const dimples = useDimples();
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="relative block drop-shadow-[0_6px_10px_rgb(17_24_39/0.28)]">
      <defs>
        <radialGradient id="gb-base" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#f6f8fa" />
          <stop offset="82%" stopColor="#e3e8ee" />
          <stop offset="100%" stopColor="#c3ccd6" />
        </radialGradient>
        <radialGradient id="gb-limb" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#0f172a" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id="gb-spec" cx="34%" cy="27%" r="22%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="gb-clip">
          <circle cx="50" cy="50" r={R} />
        </clipPath>
      </defs>

      <circle cx="50" cy="50" r={R} fill="url(#gb-base)" />

      {/* dimples rotate with scroll; lighting below/above stays fixed → reads as rolling */}
      <g clipPath="url(#gb-clip)">
        <motion.g style={{ rotate: spin, originX: "50px", originY: "50px" }}>
          {dimples.map((d, i) => (
            <g key={i} transform={`rotate(${d.angle} ${d.x} ${d.y})`} opacity={d.o}>
              {/* inner shadow (upper-left rim) + catch-light (lower-right rim) */}
              <ellipse cx={d.x - 0.35} cy={d.y - 0.35} rx={d.rx} ry={d.ry} fill="#475569" fillOpacity="0.5" />
              <ellipse cx={d.x + 0.45} cy={d.y + 0.45} rx={d.rx * 0.72} ry={d.ry * 0.72} fill="#ffffff" fillOpacity="0.9" />
            </g>
          ))}
        </motion.g>
      </g>

      <circle cx="50" cy="50" r={R} fill="url(#gb-limb)" />
      <ellipse cx="36" cy="29" rx="17" ry="12" fill="url(#gb-spec)" />
      <circle cx="50" cy="50" r={R - 0.4} fill="none" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="0.8" />
    </svg>
  );
}
