"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { nudge } from "@/components/mood/Motion";
import { Ph } from "@/components/mood/MoodBoard";
import { Pile, type PileItem } from "@/components/mood/Pile";
import { GELATO_PALETTE } from "@/lib/flavor-tone";

export type ScatterStory = {
  href: string;
  title: string;
  /** Just the date: "December 13, 2026". The place is on the story's own page. A flavor has none. */
  date?: string;
  /** The lead photo, in its own shape; until there is one, a block the color of a gelato. */
  src?: string;
  /** The photo's own shape ("4 / 5") and where its faces are. */
  ratio?: string;
  focus?: [number, number];
  /** That block's color: the flavor's own gelato color. Stories without one take turns through the palette. */
  color?: string;
  /** With no photo: the thing itself, cut out, sitting on the colored block. */
  cutout?: string;
  /** Its cut-out looks heavy (dark and solid): it sits low on the circle instead of floating over it. */
  heavy?: boolean;
  /**
   * With no photo and no cut-out of its own: its fruit, on the colored circle
   * instead, at its real size next to the others (`size`, in % of the circle: a
   * lemon nearly fills it, a pistachio is small). Small things that come in
   * numbers (pistachios, blackberries) come as a little pile of them.
   */
  fruit?: { src: string; size: number; pile?: string[] };
};

/** Cards nearly as wide as their column, a little narrower now and then, so they fit together like a puzzle. */
const SIZES = [1, 0.84, 0.92, 0.78, 0.96, 0.88];
const ALIGN = ["mr-auto", "ml-auto", "mx-auto", "ml-auto", "mr-auto", "mx-auto"];

/**
 * The stories (or the flavors) as a loose masonry, like the home: each one its
 * photo in its own shape (or a bright circle of the gelato's color, its cut-out
 * spilling over the edge), then the date and
 * the title under it, on the cream, straight. Click one to go in.
 */
/** `round`: every card a circle, photos too (the Flavors page). */
export function StoryScatter({ stories, round = false }: { stories: ScatterStory[]; round?: boolean }) {
  const items: PileItem[] = stories.map((story, i) => {
    // On Flavors the circle's size says what it holds: biggest with the flavor's own image (a photo or its cut-out), medium with a fruit, smallest with only its color.
    const size = round ? (story.src || story.cutout ? 1 : story.fruit ? 0.78 : 0.56) : SIZES[i % SIZES.length];
    const ratio = story.src && !round ? (story.ratio ?? "4 / 5") : "1 / 1";
    const [rw, rh] = ratio.split("/").map(Number);
    return {
      key: story.href,
      kind: "photo",
      h: size * (rh / rw) + 0.22,
      node: (
        <Link href={story.href} className={`block ${ALIGN[i % ALIGN.length]}`} style={{ width: `${size * 100}%` }}>
          <CardArt story={story} i={i} round={round} ratio={ratio} />
          {/* The date and title under it, on the cream: never on the photo. */}
          {story.date && <p className="mt-4 text-small uppercase tracking-[0.02em] text-content-dim">{story.date}</p>}
          <h2 className={`${story.date ? "mt-2" : "mt-4"} text-balance text-[clamp(1.5rem,2.4vw,2.2rem)] leading-[0.95]`}>{story.title}</h2>
        </Link>
      ),
    };
  });
  return <Pile items={items} />;
}

/** A card's picture: the photo in its own shape, or a bright circle of the gelato's color with the thing itself on it. Shared by the Stories index. */
export function CardArt({ story, i, round = false, ratio }: { story: ScatterStory; i: number; round?: boolean; ratio: string }) {
  return (
    story.src ? (
      round ? (
        <div className="p-[12%]">
          <Ph ratio="1 / 1" label="" src={story.src} focus={story.focus} tone={i} round />
        </div>
      ) : (
        <Ph ratio={ratio} label="" src={story.src} focus={story.focus} tone={i} />
      )
    ) : (
      // No photo yet: a bright circle of the gelato's color, the thing itself on it, spilling over the edge.
      <div className={story.heavy ? "px-[12%] pt-[8%] pb-[10%]" : "p-[12%]"}>
        <div className="relative aspect-square">
          {/* The circle and what's on it drift apart a little as you scroll, so the thing seems to hover just off it. */}
          <Float px={6} className="absolute inset-0 rounded-full" style={{ background: story.color ?? GELATO_PALETTE[i % GELATO_PALETTE.length] }} />
          <Float px={-12} className="absolute inset-0">
          {story.cutout ? (
            // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out over its circle
            <img src={story.cutout} alt="" className={`absolute object-contain ${story.heavy ? "bottom-[-6%] left-[7%] h-[86%] w-[86%] object-bottom" : "top-[-18%] left-[14%] h-[96%] w-[96%]"}`} />
          ) : story.fruit?.pile ? (
            <FruitPile srcs={story.fruit.pile} size={story.fruit.size} />
          ) : (
            story.fruit && (
              // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out over its circle
              <img
                src={story.fruit.src}
                alt=""
                className="absolute object-contain"
                style={{
                  width: `${story.fruit.size}%`,
                  height: `${story.fruit.size}%`,
                  left: `${(100 - story.fruit.size) / 2 + 10}%`,
                  top: `${-18 * (story.fruit.size / 96)}%`,
                }}
              />
            )
          )}
          </Float>
        </div>
      </div>
    )
  );
}

/**
 * Where each piece of a pile sits on its circle (left and top of its middle, in
 * % of the circle) and how it's turned: a little heap resting on the lower part
 * of the circle, a couple spilling off its edge, the way pistachios land on a table.
 */
const PILE = [
  { x: 34, y: 74, turn: -14 },
  { x: 52, y: 80, turn: 22 },
  { x: 70, y: 72, turn: -6 },
  { x: 44, y: 62, turn: 38 },
  { x: 62, y: 60, turn: -30 },
  { x: 24, y: 88, turn: 12 },
  { x: 80, y: 90, turn: -40 },
];

function FruitPile({ srcs, size }: { srcs: string[]; size: number }) {
  return (
    <>
      {PILE.map((at, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- transparent cut-outs over their circle
        <img
          key={i}
          src={srcs[i % srcs.length]}
          alt=""
          className="absolute object-contain"
          style={{
            width: `${size}%`,
            height: `${size}%`,
            left: `${at.x - size / 2}%`,
            top: `${at.y - size / 2}%`,
            transform: `rotate(${at.turn}deg)`,
          }}
        />
      ))}
    </>
  );
}

/** A block that drifts `px` pixels against the scroll. */
function Float({ px, className, style, children }: { px: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => (el.current ? nudge(el.current, px) : undefined), [px]);
  return (
    <div ref={el} className={className} style={style}>
      {children}
    </div>
  );
}
