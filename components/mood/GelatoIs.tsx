"use client";

import { useEffect, useState, Fragment, type ReactNode } from "react";

export interface GelatoLine {
  /** The one word, huge: "fun", "memories". */
  word: string;
  /** A few plain sentences under it, said the way I'd say it to a friend. */
  note: string;
}

/**
 * The opening of the home, inside the first rain (its `flow` mode): GELATO,
 * as wide as the screen, then one giant word after another, FUN, MEMORIES,
 * PEOPLE..., each with a short paragraph under it saying what I mean.
 *
 * The words are simply there, one under the other, and you find them by
 * scrolling: each holds still in the middle for a moment, then the next one
 * comes up from below and pushes it off the top. Nothing fades or zooms. The
 * photos fall behind them; nothing ever covers a word.
 */

/** Screens each word takes: one to hold still, the rest to be pushed away. The home page counts on 1.6 (SCREENS_PER_WORD). */
// On a phone the words don't hold still: each comes with its photos right after, no empty screens between.
const BLOCK = "md:h-[160svh]";
const HOLD = "md:sticky md:top-0 md:h-svh";
/** Each big word leans a little, one way then the other, like the titles on Stories and Flavors. */
const TILT = [-4, 3.5, -3, 4, -4.5, 3, -3.5];

/**
 * `between`: what comes after GELATO and after each word (phones put the
 * opening's photos there, since the words take the whole width).
 */
export function GelatoIs({ lines, between = [] }: { lines: GelatoLine[]; between?: ReactNode[] }) {
  // Font sizes in px that make each big word as wide as the screen allows.
  const [fit, setFit] = useState<{ gelato: number; words: number[] } | null>(null);

  useEffect(() => {
    const measure = () => {
      const font = getComputedStyle(document.body).fontFamily;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = `100px ${font}`;
      const w = window.innerWidth;
      const vh = window.innerHeight;
      const size = (text: string, share: number, cap: number) =>
        Math.min((share * w * 100) / ctx.measureText(text.toUpperCase()).width, cap * vh);
      setFit({ gelato: size("GELATO", 0.9, 0.6), words: lines.map((l) => size(l.word, 0.88, 0.36)) });
    };
    document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [lines]);

  const big = "whitespace-nowrap uppercase leading-[0.8] tracking-[-0.02em]";

  return (
    <div className="text-center">
      <div className={BLOCK}>
        <div className={`${HOLD} flex items-center justify-center max-md:h-[55svh]`}>
          <p className={big} style={{ fontSize: fit ? fit.gelato : "22vw", transform: `rotate(${TILT[0]}deg)` }}>
            Gelato
          </p>
        </div>
      </div>
      {between[0]}

      {lines.map((l, i) => (
        <Fragment key={l.word}>
        <div className={BLOCK}>
          <div className={`${HOLD} flex flex-col items-center justify-center px-5 max-md:pt-16 max-md:pb-2 sm:px-8`}>
            <p className={big} style={{ fontSize: fit ? fit.words[i] : "18vw", transform: `rotate(${TILT[(i + 1) % TILT.length]}deg)` }}>
              {l.word}
            </p>
            <p className="mt-8 max-w-[34ch] text-body">{l.note}</p>
          </div>
        </div>
        {between[i + 1]}
        </Fragment>
      ))}
    </div>
  );
}
