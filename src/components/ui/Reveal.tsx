"use client";

import { motion, useReducedMotion } from "framer-motion";

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  /** slide in from the side instead of from below (px; negative = from the left) */
  x?: number;
  className?: string;
  as?: "div" | "li";
}

/** Fades + lifts content into view once as it scrolls in (just fades when "reduce motion" is on). */
export default function Reveal({ children, delay = 0, y = 28, x = 0, className, as = "div" }: RevealProps) {
  const reduce = useReducedMotion();
  const Comp = as === "li" ? motion.li : motion.div;
  return (
    <Comp
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: reduce ? 0.2 : 0.7, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}
