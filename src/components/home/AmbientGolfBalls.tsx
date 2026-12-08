"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/format";

/**
 * Full-page atmospheric layer of softly shaded, dimpled golf balls.
 * Fixed behind the homepage content (z-[1]); every content container sits at z-[2],
 * so balls drift above section backgrounds but always beneath text, cards and buttons.
 * Foreground balls are small and sharp, background balls are larger and blurred,
 * and each depth parallaxes at its own speed while gently floating.
 */

interface Ball {
  left: string;
  top: string;
  size: number;
  depth: number; // 0 (far) .. 1 (near) — drives parallax speed
  blur: number;
  opacity: number;
  float: number; // seconds per float cycle
  delay: number;
  rotate: number;
  mobile?: boolean; // also shown on small screens
}

const BALLS: Ball[] = [
  // below the hero (the hero itself stays clear)
  { left: "92%", top: "105%", size: 90, depth: 0.5, blur: 2, opacity: 0.4, float: 10, delay: 0.8, rotate: 40 },
  { left: "3%", top: "128%", size: 36, depth: 0.95, blur: 0, opacity: 0.55, float: 6.5, delay: 1.6, rotate: -10, mobile: true },
  { left: "48%", top: "150%", size: 160, depth: 0.2, blur: 10, opacity: 0.22, float: 13, delay: 0.2, rotate: 15 },
  { left: "84%", top: "175%", size: 30, depth: 1, blur: 0, opacity: 0.5, float: 7.5, delay: 2.4, rotate: 60 },
  { left: "14%", top: "195%", size: 110, depth: 0.35, blur: 5, opacity: 0.28, float: 12, delay: 1, rotate: -30, mobile: true },
  { left: "70%", top: "225%", size: 52, depth: 0.7, blur: 1, opacity: 0.5, float: 8, delay: 0.6, rotate: 25 },
  { left: "30%", top: "255%", size: 24, depth: 1, blur: 0, opacity: 0.5, float: 6, delay: 1.8, rotate: -45 },
  { left: "90%", top: "280%", size: 140, depth: 0.25, blur: 8, opacity: 0.22, float: 12.5, delay: 0.3, rotate: 5, mobile: true },
  { left: "8%", top: "305%", size: 48, depth: 0.8, blur: 0.5, opacity: 0.55, float: 7, delay: 2.2, rotate: 35 },
  { left: "55%", top: "330%", size: 80, depth: 0.45, blur: 3, opacity: 0.3, float: 10, delay: 1.4, rotate: -15 },
];

/** Shared SVG defs: dimple pattern, sphere shading, specular highlight. */
function BallDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <radialGradient id="gb-dimple" cx="0.45" cy="0.4" r="0.6">
          <stop offset="0%" stopColor="#000" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#000" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <pattern id="gb-dimples" width="9" height="7.8" patternUnits="userSpaceOnUse">
          <circle cx="2.25" cy="1.95" r="2.5" fill="url(#gb-dimple)" />
          <circle cx="6.75" cy="5.85" r="2.5" fill="url(#gb-dimple)" />
        </pattern>
        <radialGradient id="gb-base" cx="0.36" cy="0.32" r="0.75">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f1f2ee" />
          <stop offset="85%" stopColor="#cfd3cb" />
          <stop offset="100%" stopColor="#a9afa5" />
        </radialGradient>
        <radialGradient id="gb-shade" cx="0.36" cy="0.32" r="0.72">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="70%" stopColor="#111827" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#111827" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id="gb-spec" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="gb-clip">
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>
    </svg>
  );
}

function GolfBallSvg({ rotate }: { rotate: number }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
      <ellipse cx="54" cy="96" rx="30" ry="5" fill="#111827" opacity="0.10" />
      <circle cx="50" cy="50" r="48" fill="url(#gb-base)" />
      <g clipPath="url(#gb-clip)">
        <rect x="-20" y="-20" width="140" height="140" fill="url(#gb-dimples)" transform={`rotate(${rotate} 50 50)`} />
      </g>
      <circle cx="50" cy="50" r="48" fill="url(#gb-shade)" />
      <ellipse cx="36" cy="30" rx="16" ry="11" fill="url(#gb-spec)" transform="rotate(-30 36 30)" />
    </svg>
  );
}

function FloatingBall({ ball }: { ball: Ball }) {
  const { scrollY } = useScroll();
  const reduce = useReducedMotion();
  // nearer balls travel further per scroll (parallax)
  const y = useTransform(scrollY, (v) => (reduce ? 0 : -v * (0.15 + ball.depth * 0.55)));

  return (
    <motion.div
      className={cn("absolute", !ball.mobile && "hidden md:block")}
      style={{
        left: ball.left,
        top: ball.top,
        width: ball.size,
        height: ball.size,
        y,
        opacity: ball.opacity,
        filter: ball.blur ? `blur(${ball.blur}px)` : undefined,
      }}
    >
      <motion.div
        className="h-full w-full"
        animate={reduce ? undefined : { y: [0, -14 * (0.4 + ball.depth), 0], rotate: [0, 8, 0] }}
        transition={{ duration: ball.float, delay: ball.delay, repeat: Infinity, ease: "easeInOut" }}
      >
        <GolfBallSvg rotate={ball.rotate} />
      </motion.div>
    </motion.div>
  );
}

export default function AmbientGolfBalls() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
      <BallDefs />
      {BALLS.map((b, i) => (
        <FloatingBall key={i} ball={b} />
      ))}
    </div>
  );
}
