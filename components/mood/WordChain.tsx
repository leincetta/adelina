"use client";

import { useEffect, useRef } from "react";
import { track } from "@/components/mood/Motion";

/** How many times the word repeats: enough to stay wider than the screen while it slides. */
const REPEAT = 10;
/** How far the chain slides across its whole pass through the screen, in vw, each way from the middle. */
const TRAVEL = 30;

/**
 * One of the home's big words as a chain across the page (FOOD FOOD FOOD…),
 * sliding sideways as you scroll: the scroll drives it, it never moves on its
 * own. Every other word slides the other way. Held still for reduced motion.
 * Screen readers get the word once. Also each inner page's title
 * (STORIES STORIES…), so the calm pages still echo the home.
 */
export function WordChain({
  word,
  reverse = false,
  heading = false,
  as,
}: {
  word: string;
  reverse?: boolean;
  heading?: boolean;
  /** The element screen readers get the word in: h1 when it's the page's title. */
  as?: "h1" | "h2" | "p";
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.style.willChange = "transform";
    return track(el, (p) => {
      el.style.transform = `translate3d(calc(-50% + ${((reverse ? -p : p) * TRAVEL).toFixed(2)}vw), 0, 0)`;
    });
  }, [reverse]);
  const Word = as ?? (heading ? "h2" : "p");
  return (
    <div className="relative overflow-hidden">
      <Word className="sr-only">{word}</Word>
      <div
        ref={row}
        aria-hidden
        style={{ transform: "translate3d(-50%, 0, 0)" }}
        className="relative left-1/2 flex w-max gap-[0.3em] whitespace-nowrap uppercase leading-[0.85] tracking-[-0.02em] [font-size:22vw] md:[font-size:13vw]"
      >
        {Array.from({ length: REPEAT }, (_, i) => (
          <span key={i}>{word}</span>
        ))}
      </div>
    </div>
  );
}
