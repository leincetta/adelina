import type { ReactNode } from "react";
import { Ph } from "@/components/mood/MoodBoard";
import type { PileItem } from "@/components/mood/Pile";
import { FloatingCutout } from "@/components/mood/FloatingCutout";
import { WordChain } from "@/components/mood/WordChain";
import { isHeavy, ratioOf, type Asset } from "@/lib/figma-photos";

/**
 * The tiles of the home's pile: a photo circle, one of the GELATO words with
 * its note, or a part about me (title, paragraphs). Each says roughly
 * how tall it is, in column widths, so the columns come out even.
 */

/** A column at its widest is about 44 characters of body text, a line about 0.066 of its width. */
const textHeight = (chars: number) => Math.ceil(chars / 44) * 0.066;

/** Photos nearly as wide as their column, a little narrower now and then, so they fit together like a puzzle. */
const SIZES = [0.88, 1, 0.8, 0.94, 0.74];
const ALIGN = ["mr-auto", "ml-auto", "mx-auto", "ml-auto", "mr-auto"];

/** A photo in its own shape, never cropped into a circle, at its own size in the column. */
export function photoTile(photo: Asset, i: number): PileItem {
  const size = SIZES[i % SIZES.length];
  const ratio = ratioOf(photo);
  const [rw, rh] = ratio.split("/").map(Number);
  return {
    key: `photo-${photo.src}`,
    kind: "photo",
    h: size * (rh / rw),
    node: (
      <div aria-hidden className={ALIGN[(i * 3 + 1) % ALIGN.length]} style={{ width: `${size * 100}%` }}>
        <Ph ratio={ratio} label={photo.caption ?? ""} src={photo.src} video={photo.video} focus={photo.focus} tone={i} />
      </div>
    ),
  };
}

/** The words lean a little, one way then the other; the notes under them stay straight, to read. */

/** One word, a good size but far smaller than GELATO, with its note under it in small type. Straight, like everything. */
/** How wide each capital is in the site's typeface, in em (measured from teka). */
const CAPS: Record<string, number> = {
  A: 0.68, B: 0.65, C: 0.7, D: 0.7, E: 0.6, F: 0.58, G: 0.73, H: 0.69, I: 0.26, J: 0.43, K: 0.67, L: 0.53, M: 0.85,
  N: 0.71, O: 0.74, P: 0.64, Q: 0.75, R: 0.66, S: 0.65, T: 0.61, U: 0.68, V: 0.66, W: 0.93, X: 0.66, Y: 0.64, Z: 0.6,
};
const emWide = (word: string) => [...word.toUpperCase()].reduce((w, c) => w + (CAPS[c] ?? 0.3), 0);

/**
 * A big word that breaks the home's grid: a row of its own, edge to edge,
 * the word repeated as a chain (FOOD FOOD FOOD…) sliding sideways as you
 * scroll, every other one the other way (`WordChain`). Under it, the
 * chapter's face: its best photo, big, in its own shape, with the few lines
 * beside it at body size; they swap sides from one word to the next. The
 * many small photos come after.
 */
export function WordBreak({ word, body, i, anchor, heading = false }: { word: string; body: string[]; i: number; anchor?: Asset; heading?: boolean }) {
  const flip = i % 2 === 1;
  return (
    <div>
      <WordChain word={word} reverse={flip} heading={heading} />
      <div
        className={`mt-10 flex flex-col gap-10 px-6 sm:px-10 md:mt-[4vw] md:items-end md:gap-[5vw] md:px-[5vw] ${flip ? "md:flex-row-reverse" : "md:flex-row"}`}
      >
        {anchor && (
          <div aria-hidden className="w-full shrink-0 md:w-[38vw]">
            <Ph ratio={ratioOf(anchor)} label={anchor.caption ?? ""} src={anchor.src} video={anchor.video} focus={anchor.focus} tone={i} />
          </div>
        )}
        <div className="max-w-[34ch]">
          {body.map((p, k) => (
            <p key={k} className={`text-body ${k ? "mt-5" : ""}`}>
              {p}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * One of the big words (JOY, MEMORIES…), as wide as its column, so a short
 * word is huge and a long one still fits (never past 12rem), then its few
 * sentences, well apart from it.
 */
export function wordTile(word: string, note: string): PileItem {
  const fit = `min(12rem, calc(96cqw / ${emWide(word).toFixed(2)}))`;
  return {
    key: `word-${word}`,
    kind: "text",
    h: Math.min(0.45, 0.9 / emWide(word)) + 0.12 + textHeight(note.length) * 0.8,
    node: (
      <div className="w-full [container-type:inline-size]">
        <p className="whitespace-nowrap uppercase leading-[0.8] tracking-[-0.02em]" style={{ fontSize: fit }}>
          {word}
        </p>
        <p className="mt-10 max-w-[30ch] text-small leading-relaxed md:mt-12">{note}</p>
      </div>
    ),
  };
}

/**
 * A part about me on the home, with the same big type as the words (JOY,
 * MEMORIES…): uppercase, its longest word as wide as its column (never past
 * 12rem), then its paragraphs, well apart from it.
 */
export function bigPartTile(key: string, title: string, body: string[]): PileItem {
  const longest = Math.max(...title.split(/\s+/).map(emWide));
  const lines = Math.max(1, Math.ceil(emWide(title) / Math.max(longest, 1)));
  return {
    key: `part-${key}`,
    kind: "text",
    h: lines * Math.min(0.45, 0.9 / longest) + 0.12 + body.reduce((h, p) => h + textHeight(p.length) + 0.05, 0),
    node: (
      <div className="w-full [container-type:inline-size]">
        <h2 className="uppercase leading-[0.8] tracking-[-0.02em]" style={{ fontSize: `min(12rem, calc(96cqw / ${longest.toFixed(2)}))` }}>
          {title}
        </h2>
        <div className="mt-10 max-w-[36ch] md:mt-12">
          {body.map((p, i) => (
            <p key={i} className={`text-body ${i ? "mt-5" : ""}`}>
              {p}
            </p>
          ))}
        </div>
      </div>
    ),
  };
}

/** A part of a story: its title, then its paragraphs. No label above it. */
export function partTile(key: string, title: string, body: string[], extra?: ReactNode): PileItem {
  return {
    key: `part-${key}`,
    kind: "text",
    h: 0.08 + Math.ceil(title.length / 16) * 0.14 + body.reduce((h, p) => h + textHeight(p.length) + 0.05, 0) + (extra ? 0.3 : 0),
    node: (
      <div className="max-w-[36ch] text-left">
        <h2 className="text-balance text-[clamp(2rem,3.6vw,3.4rem)] leading-[0.9]">
          {title}
        </h2>
        {body.map((p, i) => (
          <p key={i} className="mt-5 text-body">
            {p}
          </p>
        ))}
        {extra}
      </div>
    ),
  };
}

/**
 * Where the cut-out sits on its circle, in % of the circle: never quite inside
 * it, one side always breaking out past the edge (up and right, down and
 * left, over the top...), so the circles feel alive next to the still photos.
 */
const BREAKOUT = [
  { left: 24, top: -20, size: 92 },
  { left: -18, top: 22, size: 90 },
  { left: 8, top: -20, size: 88 },
  { left: 20, top: 18, size: 96 },
  { left: -14, top: -16, size: 90 },
];
/**
 * Where a heavy cut-out sits (dark and solid, like the sandwich): resting on
 * the circle's base, its own bottom edge just under it (`bottom`, in % of the
 * circle, drawn from the object's bottom whatever its shape), so the base is
 * covered but the object doesn't hang below. Never floating over the top.
 */
const SETTLED = [
  { left: 4, bottom: -6, size: 88 },
  { left: 10, bottom: -5, size: 84 },
  { left: 6, bottom: -7, size: 90 },
];
const CIRCLE_SIZES = [1, 0.86, 0.94, 0.8];
/** The boldest of the gelato colors: passion fruit, blackberry, lemon, fig, zabaione, pistachio. */
const BRIGHT = ["#f0b030", "#6e2a5c", "#f2e27d", "#7e3b52", "#ebc46a", "#a9b57a"];

/** A bright gelato-colored circle with a cut-out on it, part of it spilling over the edge. */
/** The cut-out and its circle drift apart a little as you scroll (`float`, on everywhere). */
export function cutoutTile(cutout: Asset, i: number, color?: string, float = true): PileItem {
  const size = CIRCLE_SIZES[i % CIRCLE_SIZES.length];
  const heavy = isHeavy(cutout.src);
  const b = heavy ? SETTLED[i % SETTLED.length] : BREAKOUT[i % BREAKOUT.length];
  return {
    key: `cutout-${cutout.src}-${i}`,
    kind: "photo",
    h: size,
    node: (
      // The padding is room for the part that breaks out, so it never reaches the next tile either.
      <div aria-hidden className={["ml-auto", "mx-auto", "mr-auto"][i % 3]} style={{ width: `${size * 100}%`, padding: heavy ? "6% 10% 10%" : "15%" }}>
        <FloatingCutout
          src={cutout.src}
          color={color ?? BRIGHT[i % BRIGHT.length]}
          float={float}
          imgStyle={
            "bottom" in b
              ? { left: `${b.left}%`, bottom: `${b.bottom}%`, width: `${b.size}%`, height: `${b.size}%`, objectPosition: "bottom" }
              : { left: `${b.left}%`, top: `${b.top}%`, width: `${b.size}%`, height: `${b.size}%` }
          }
        />
      </div>
    ),
  };
}

/** A video as a tile of its own: the whole width of its column, in its own shape, playing on a loop with no sound. */
export function videoTile(src: string, poster: string, ratio = "16 / 9"): PileItem {
  const [rw, rh] = ratio.split("/").map(Number);
  return {
    key: `video-${src}`,
    kind: "photo",
    h: rh / rw,
    node: (
      <video
        src={src}
        poster={poster}
        autoPlay
        loop
        muted
        playsInline
        aria-hidden
        className="block w-full object-cover"
        style={{ aspectRatio: ratio }}
      />
    ),
  };
}
