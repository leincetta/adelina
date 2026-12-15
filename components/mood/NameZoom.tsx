"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { track } from "@/components/mood/Motion";
import type { Asset } from "@/lib/figma-photos";

/**
 * The way into the origin part of the home: the town's name, huge, cut out of
 * the cream so a photo of the town shows through its letters. Scrolling zooms
 * into one letter (the I of VILLA, a solid stem) until the photo fills the
 * whole screen, edge to edge. Then the photo darkens and stays put behind
 * whatever comes next (the children: the timeline), which plays over it, until
 * the whole part scrolls away.
 */

const LINES = ["VILLA", "ADELINA"];
/** The zoom goes into this letter of the first line: the I, whose stem is solid. */
const INTO = 1;
/** Screens of scrolling the scene lasts. */
const LENGTH = 3.2;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function NameZoom({
  photo,
  kicker,
  children,
}: {
  photo: Asset;
  kicker?: string;
  children?: ReactNode;
}) {
  const whole = useRef<HTMLElement>(null);
  const section = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const word = useRef<SVGGElement>(null);
  const first = useRef<SVGTextElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const paper = useRef<SVGRectElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // The SVG is drawn in screen pixels, so the letters can be sized to fit.
  useEffect(() => {
    const measure = () =>
      setSize({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const el = section.current;
    const all = whole.current;
    const g = word.current;
    const line = first.current;
    const cream = paper.current;
    if (!el || !all || !g || !line || !cream || !size) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined;
    let gone = false;

    // Measured once the font has loaded: before, the letters sit elsewhere.
    document.fonts.ready.then(() => {
      if (gone) return;
      // Where the I's stem is, and how far to zoom until it covers the screen.
      const box = line.getExtentOfChar(INTO);
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height * 0.6;
      const stem = Math.max(4, box.width * 0.4);
      const max = (2.4 * Math.max(size.w, size.h)) / stem;

      // Watched on the whole part, which stays near the screen to the end; measured on the zoom's own scroll.
      stop = track(all, (_p, _r, vh) => {
        const rect = el.getBoundingClientRect();
        const run = rect.height - vh;
        const p = run > 0 ? clamp01(-rect.top / run) : 0;
        // Holds a moment, zooms, then the photo holds full screen.
        const t = still
          ? p > 0.45
            ? 1
            : 0
          : smooth(clamp01((p - 0.08) / 0.62));
        const s = Math.exp(t * Math.log(max));
        g.setAttribute(
          "transform",
          `translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`,
        );
        // The last of the cream fades, so the town always ends up edge to edge.
        cream.style.opacity = String(1 - clamp01((t - 0.8) / 0.2));
        if (picture.current)
          picture.current.style.transform = `scale(${1.25 - 0.25 * t})`;
        if (label.current)
          label.current.style.opacity = String(1 - clamp01(t * 4));
        // Once the town fills the screen, it darkens for what plays over it.
        if (shade.current)
          shade.current.style.opacity = String(
            0.6 * smooth(clamp01((p - 0.78) / 0.22)),
          );
      });
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [size]);

  const font = size ? Math.min(size.w * 0.21, size.h * 0.3) : 0;
  const lead = font * 0.86;

  return (
    <section ref={whole} className="relative">
      {/* Stays on screen for the whole part, and no further; everything after it scrolls over it. */}
      <div className="absolute inset-0">
        <div className="sticky top-0 h-svh overflow-hidden bg-surface">
          {/* The town, full screen behind the cream. */}
          <div ref={picture} className="absolute inset-0 will-change-transform">
            <Image
              src={photo.src}
              alt={photo.caption ?? "Villa Adelina"}
              fill
              sizes="100vw"
              loading="eager"
              className="object-cover"
            />
          </div>

          {/* The cream with the name cut out of it. */}
          {size && (
            <svg
              className="absolute inset-0 h-full w-full"
              width={size.w}
              height={size.h}
              aria-hidden
            >
              <defs>
                <mask
                  id="name-zoom-mask"
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width={size.w}
                  height={size.h}
                >
                  <rect width={size.w} height={size.h} fill="white" />
                  <g ref={word}>
                    {LINES.map((text, i) => (
                      <text
                        key={text}
                        ref={i === 0 ? first : undefined}
                        x={size.w / 2}
                        y={
                          size.h / 2 +
                          (i - (LINES.length - 1) / 2) * lead +
                          font * 0.36
                        }
                        textAnchor="middle"
                        fontSize={font}
                        fill="black"
                        style={{
                          fontFamily: "var(--font-sans)",
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {text}
                      </text>
                    ))}
                  </g>
                </mask>
              </defs>
              <rect
                ref={paper}
                width={size.w}
                height={size.h}
                className="fill-surface"
                mask="url(#name-zoom-mask)"
              />
            </svg>
          )}

          <div
            ref={shade}
            aria-hidden
            className="absolute inset-0 bg-black opacity-0"
          />

          {kicker && (
            <p
              ref={label}
              className="absolute inset-x-0 top-[12svh] text-center text-small uppercase tracking-[0.02em] text-content-dim"
            >
              {kicker}
            </p>
          )}
          <h2 className="sr-only">Villa Adelina</h2>
        </div>
      </div>

      {/* The scroll the zoom takes. */}
      <div
        ref={section}
        className="relative"
        style={{ height: `${LENGTH * 100}svh` }}
      />

      {children && <div className="relative">{children}</div>}
    </section>
  );
}
