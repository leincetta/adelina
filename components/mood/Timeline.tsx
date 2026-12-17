"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { track } from "@/components/mood/Motion";
import type { Asset } from "@/lib/figma-photos";

export interface TimelineStop {
  /** A short name for the stop: "1909", "Today" (not shown). */
  when: string;
  /** A longer name for the stop ("Tuy, 1925 → Villa Adelina"); no longer shown over the paragraph. */
  label?: string;
  text: string[];
  photo?: Asset;
  /** Something else to show in place of a photo, like the map. */
  visual?: ReactNode;
}

/**
 * The origin part of the home, as one sideways ride. First one line, "It all
 * started in Villa Adelina", in uppercase so huge it can't be read at once; the
 * page holds still while scrolling down slides it across, and right after its
 * last word the timeline's stops follow on the same strip, dragged along with
 * it: each a photo (or the map) beside its paragraph.
 *
 * It starts like the rest of the page, dark type on the cream; as the line
 * slides the cream goes dark and the type light, so the stops arrive on black.
 *
 * Photos as they are, no frame, no filter; the words are always beside the
 * picture, never on it.
 */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

type RGB = [number, number, number];
/** The site's cream and its type, then the night's black. */
const CREAM: RGB = [246, 240, 229];
const INK: RGB = [36, 27, 20];
const BLACK: RGB = [0, 0, 0];
const mix = (a: RGB, b: RGB, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;
/** Slow in, slow out. */
const ease = (t: number) => t * t * (3 - 2 * t);

export function Timeline({ stops, line }: { stops: TimelineStop[]; line?: string }) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLElement>(null);

  useEffect(() => {
    // The strip slides this many pixels for each pixel scrolled: the ride takes half the scroll it would one to one.
    // On a phone, where only the line rides, it goes one to one so it can be read.
    let SPEED = 2;
    const el = section.current;
    const strip = rail.current;
    if (!el || !strip) return;
    // How far the strip slides: its width past the screen's. The scroll it takes is half that (SPEED).
    let travel = 0;
    let lineTravel = 0;
    // After the last stop, a little more scroll where nothing moves and the black turns back to the cream.
    let settle = 0;
    const measure = () => {
      // On a phone only the line rides sideways; the stops come after it as a column, scrolled the usual way.
      const phone = window.matchMedia("(max-width: 767px)").matches;
      SPEED = phone ? 1 : 2;
      travel = Math.max(0, strip.scrollWidth - window.innerWidth);
      // Where the stops take over: when the first one has come in from the right.
      lineTravel = phone ? travel : first.current ? Math.min(travel, Math.max(0, first.current.offsetLeft - window.innerWidth * 0.08)) : 0;
      // On a phone the column stays on black and melts back into the cream at its own end.
      settle = line && !phone ? window.innerHeight * 0.7 : 0;
      el.style.height = `${travel / SPEED + settle + window.innerHeight}px`;
    };
    measure();
    document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
    const stop = track(el, (_p, rect, vh) => {
      const run = Math.max(0, rect.height - vh);
      const scrolled = Math.min(run, Math.max(0, -rect.top));
      const x = Math.min(travel, scrolled * SPEED);
      strip.style.transform = `translate3d(${-x}px, 0, 0)`;
      const screen = panel.current;
      if (line && screen && words.current) {
        // In: the colors turn while the line goes by, done before the first stop arrives.
        const into = ease(clamp01((x / Math.max(1, lineTravel) - 0.1) / 0.7));
        // Out: once the last stop has stopped, they turn back.
        const out = settle > 0 ? ease(clamp01((scrolled - travel / SPEED) / settle)) : 0;
        const t = into * (1 - out);
        screen.style.backgroundColor = mix(CREAM, BLACK, t);
        // The type turns faster, around the middle of the background's turn, so the two are only the same gray for a moment.
        const type = ease(clamp01((t - 0.4) / 0.2));
        words.current.style.color = mix(INK, CREAM, type);
        screen.style.color = mix(INK, CREAM, type);
        screen.style.setProperty("--color-content", mix(INK, CREAM, type));
        screen.style.setProperty("--color-content-dim", mix([107, 95, 82], [160, 156, 150], type));
      }
    });
    return () => {
      stop();
      window.removeEventListener("resize", measure);
    };
  }, [line]);

  return (
    <>
    <section ref={section} className="relative" style={{ height: `${(stops.length * 0.9 + 3) * 100}svh` }}>
      <div
        ref={panel}
        className="sticky top-0 flex h-svh flex-col overflow-hidden"
        style={line ? { backgroundColor: mix(CREAM, BLACK, 0) } : undefined}
      >
        <div aria-hidden className="grain-overlay" style={{ inset: "-10%" }} />

        <div className="relative flex min-h-0 flex-1 items-center">
          <div ref={rail} className="flex w-max items-center gap-[8vw] pl-[6vw] pr-[12vw] will-change-transform">
            {line && (
              <h2
                ref={words}
                className="shrink-0 whitespace-nowrap uppercase leading-[0.85] tracking-[-0.02em]"
                style={{ fontSize: "min(28svh, 20vw)", color: mix(INK, CREAM, 0) }}
              >
                {line}
              </h2>
            )}
            {stops.map((stop, i) => (
              <Stop key={i} stop={stop} ref={i === 0 ? first : undefined} className="hidden w-[min(72vw,68rem)] shrink-0 md:grid" />
            ))}
          </div>
        </div>

      </div>
    </section>
    {/* On a phone: the stops one under the other, on the black the line left behind, then back to the cream.
        They rise into the bottom of the line's screen once it has finished riding, so no empty black between. */}
    <div className={`relative md:hidden ${line ? "-mt-[32svh] bg-black" : ""}`} style={line ? ({ color: mix(INK, CREAM, 1), "--color-content": mix(INK, CREAM, 1), "--color-content-dim": "rgb(160 156 150)" } as CSSProperties) : undefined}>
      <div className="flex flex-col gap-20 px-[6vw] pt-8 pb-16">
        {stops.map((stop, i) => (
          <Stop key={i} stop={stop} className="grid" />
        ))}
      </div>
      {line && <div aria-hidden className="h-[30svh]" style={{ backgroundImage: `linear-gradient(${mix(CREAM, BLACK, 1)}, ${mix(CREAM, BLACK, 0)})` }} />}
    </div>
    </>
  );
}

/** One stop: its photo (or the map), then its paragraph beside it on a wide screen, under it on a phone. */
function Stop({ stop, className, ref }: { stop: TimelineStop; className: string; ref?: Ref<HTMLElement> }) {
  return (
    <article ref={ref} className={`items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12 ${className}`}>
      <div className="flex justify-center md:max-h-[62svh]">
        {stop.visual ??
          (stop.photo && (
            <figure className="flex max-h-full flex-col">
              <Image
                src={stop.photo.src}
                alt={stop.photo.caption ?? ""}
                width={stop.photo.w}
                height={stop.photo.h}
                sizes="(min-width: 768px) 38vw, 88vw"
                className="max-h-[70svh] w-auto object-contain md:max-h-[56svh]"
              />
              {stop.photo.caption && <figcaption className="mt-3 max-w-[40ch] text-small text-content-dim">{stop.photo.caption}</figcaption>}
            </figure>
          ))}
      </div>
      <div className="max-w-[38ch]">
        {/* Just the words: the date is on the line below, no label over them. */}
        {stop.text.map((p, j) => (
          <p key={j} className={`text-body ${j ? "mt-4" : ""}`}>
            {p}
          </p>
        ))}
      </div>
    </article>
  );
}
