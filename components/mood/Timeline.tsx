"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { track } from "@/components/mood/Motion";
import type { Asset } from "@/lib/figma-photos";

export interface TimelineStop {
  /** The short mark on the timeline: "1909", "Today". */
  when: string;
  /** A longer label above the paragraph, if the mark is too short: "Tuy, 1925 → Villa Adelina". */
  label?: string;
  text: string[];
  photo?: Asset;
  /** Something else to show in place of a photo, like the map. */
  visual?: ReactNode;
}

/**
 * The origin part of the home as a timeline you scroll through sideways: the
 * page holds still while scrolling down slides the stops
 * past from right to left, each a photo (or the map) beside its paragraph,
 * with a line along the bottom marking the dates and how far along you are.
 *
 * Photos as they are, no frame, no filter; the words are always beside the
 * picture, never on it.
 */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function Timeline({ stops }: { stops: TimelineStop[] }) {
  const section = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const el = section.current;
    const strip = rail.current;
    if (!el || !strip) return;
    return track(el, (_p, rect, vh) => {
      const run = rect.height - vh;
      const p = run > 0 ? clamp01(-rect.top / run) : 0;
      const travel = Math.max(0, strip.scrollWidth - window.innerWidth);
      strip.style.transform = `translate3d(${-p * travel}px, 0, 0)`;
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      const at = Math.round(p * (stops.length - 1));
      marks.current.forEach((m, i) => m && (m.style.opacity = i === at ? "1" : "0.4"));
    });
  }, [stops.length]);

  return (
    // Transparent: on the home it plays over the darkened town photo.
    <section ref={section} className="relative" style={{ height: `${(stops.length * 0.9 + 1) * 100}svh` }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div aria-hidden className="grain-overlay" style={{ inset: "-10%" }} />

        <div className="relative flex min-h-0 flex-1 items-center">
          <div ref={rail} className="flex w-max items-center gap-[8vw] pl-[8vw] pr-[12vw] will-change-transform">
            {stops.map((stop, i) => (
              <article key={i} className="grid w-[84vw] items-center gap-6 md:w-[min(72vw,68rem)] md:grid-cols-[1.1fr_1fr] md:gap-12">
                <div className="flex max-h-[46svh] justify-center md:max-h-[62svh]">
                  {stop.visual ??
                    (stop.photo && (
                      <figure className="flex max-h-full flex-col">
                        <Image
                          src={stop.photo.src}
                          alt={stop.photo.caption ?? ""}
                          width={stop.photo.w}
                          height={stop.photo.h}
                          sizes="(min-width: 768px) 38vw, 84vw"
                          className="max-h-[40svh] w-auto object-contain md:max-h-[56svh]"
                        />
                        {stop.photo.caption && <figcaption className="mt-3 max-w-[40ch] text-small">{stop.photo.caption}</figcaption>}
                      </figure>
                    ))}
                </div>
                <div className="max-w-[38ch]">
                  <p className="text-small uppercase tracking-[0.02em] text-content-dim">{stop.label ?? stop.when}</p>
                  {stop.text.map((p, j) => (
                    <p key={j} className="mt-4 text-body">
                      {p}
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* The timeline itself: the dates, and a line filling as you go. */}
        <div className="relative px-5 pb-[9svh] sm:px-8">
          <ol className="flex justify-between text-small uppercase tracking-[0.02em]">
            {stops.map((stop, i) => (
              <li
                key={i}
                ref={(el) => {
                  marks.current[i] = el;
                }}
                className="opacity-40 transition-opacity"
              >
                {stop.when}
              </li>
            ))}
          </ol>
          <div className="mt-3 h-px bg-tinta/20">
            <div ref={fill} className="h-px origin-left scale-x-0 bg-tinta" />
          </div>
        </div>
      </div>
    </section>
  );
}
