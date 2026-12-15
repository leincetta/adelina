"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { track } from "@/components/mood/Motion";

/**
 * A pinned scene, Apple style: the section is several screens tall, its
 * contents stay fixed on screen, and scrolling plays the scene instead of
 * moving the page. Progress runs from 0 (scene pinned) to 1 (about to let
 * go) and is written to the CSS variable --p, so whatever is inside can
 * react with plain CSS: scale(calc(0.5 + 0.5 * var(--p))) and so on.
 */
export function Scene({
  length = 3,
  className = "",
  innerClassName = "",
  style,
  children,
}: {
  /** How many screens of scrolling the scene lasts. */
  length?: number;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return track(el, (_p, rect, vh) => {
      const run = rect.height - vh;
      const p = run > 0 ? Math.max(0, Math.min(1, -rect.top / run)) : 0;
      el.style.setProperty("--p", p.toFixed(4));
    });
  }, []);

  return (
    <section
      ref={ref}
      // Above the page's rains, on the page's own cream: fruit falling out of the
      // section before passes behind the scene instead of over its words.
      className={`relative z-20 bg-surface ${className}`}
      style={{ height: `${length * 100}svh`, "--p": 0, ...style } as CSSProperties}
    >
      <div className={`sticky top-0 h-svh overflow-hidden ${innerClassName}`}>{children}</div>
    </section>
  );
}
