"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Site-wide text animation. Headings (h1–h3) rise in from below with a soft
 * blur-to-sharp reveal as they scroll into view, and body paragraphs fade up
 * just after them. It only toggles classes (it never rewrites the text), so it
 * is safe alongside React re-renders. Nothing animates under "reduce motion".
 */
const HEADINGS = "main h1, main h2, main h3";
const PARAGRAPHS = "main section p";
const SKIP = "[role=dialog], form, button, a, label, table, nav, [data-no-text-anim]";

export default function TextAnimator() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        let batch = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(batch, 5) * 70}ms`;
          batch++;
          el.classList.add("tx-in");
          io.unobserve(el);
          // drop the delay once it has played so hover effects stay snappy
          window.setTimeout(() => (el.style.transitionDelay = ""), 1400);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    const scan = () => {
      const prep = (el: HTMLElement, cls: string) => {
        if (el.dataset.tx || el.closest(SKIP)) return;
        el.dataset.tx = "1";
        el.classList.add(cls);
        io.observe(el);
      };
      document.querySelectorAll<HTMLElement>(HEADINGS).forEach((el) => prep(el, "tx-h"));
      document.querySelectorAll<HTMLElement>(PARAGRAPHS).forEach((el) => {
        if ((el.textContent ?? "").trim().length < 30) return; // labels, prices, small print
        prep(el, "tx-p");
      });
    };

    scan();
    // pick up content that renders later (data loading, accordions, route sections)
    let t = 0;
    const mo = new MutationObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(scan, 120);
    });
    const main = document.querySelector("main");
    if (main) mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(t);
    };
  }, [pathname]);

  return null;
}
