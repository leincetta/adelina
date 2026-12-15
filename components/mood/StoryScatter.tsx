"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Motion } from "@/components/mood/Motion";

export type ScatterStory = {
  href: string;
  title: string;
  /** Just the date: "December 13, 2026". The place is on the story's own page. */
  date: string;
  /** The story's lead photo; a plain gray block until there is one. */
  src?: string;
  /** One of the story's own fruit cut-outs, tucked over the photo's edge. */
  fruit?: { src: string; width: string };
};

/**
 * Where each photo lands, repeating every six stories: different sizes,
 * shapes and tilts, alternating sides, each one tucked a little under the
 * one before. `w`/`l`/`mt` are for a screen with a pointer, `wm`/`lm`/`mtm`
 * for a phone, all in vw. `speed` is how fast it drifts as you scroll.
 */
const SPOTS = [
  { w: 44, l: 6, mt: 0, wm: 82, lm: 4, mtm: 0, ratio: "4/5", rotate: -2.4, speed: 0.5, fruit: "br" },
  { w: 34, l: 58, mt: -22, wm: 70, lm: 26, mtm: -6, ratio: "3/2", rotate: 2.8, speed: 1.3, fruit: "bl" },
  { w: 38, l: 24, mt: -4, wm: 78, lm: 6, mtm: -6, ratio: "1/1", rotate: -1.4, speed: 0.8, fruit: "br" },
  { w: 30, l: 64, mt: -26, wm: 66, lm: 30, mtm: -6, ratio: "4/5", rotate: 2.2, speed: 1.5, fruit: "bl" },
  { w: 50, l: 4, mt: -6, wm: 86, lm: 2, mtm: -6, ratio: "3/2", rotate: -2.8, speed: 0.6, fruit: "br" },
  { w: 32, l: 60, mt: -18, wm: 70, lm: 26, mtm: -6, ratio: "3/4", rotate: 1.6, speed: 1.2, fruit: "bl" },
] as const;

/** Hanging off a bottom corner, its top just over the photo's lower edge: the title is at the top, and fruit never covers it. */
const CORNERS: Record<string, CSSProperties> = {
  bl: { left: "-5%", top: "80%" },
  br: { right: "-5%", top: "78%" },
};

const SHADES = ["#d8cfbf", "#cdc3b1", "#e2dacb"];
/** Wait this long on a photo before it lifts, so passing over the page doesn't set things moving. */
const INTENT = 180;
/** The space a lifted photo fills: between the top menu and the bottom bar, with a margin to leave by. */
const TOP = 80;
const BOTTOM = 48;

type Tone = "dark" | "light";

/** How light the photo is where the title sits (top-left), so the title can stay readable: dark or cream. */
function toneOf(img: HTMLImageElement): Tone {
  const size = 40;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "dark";
  const box = img.getBoundingClientRect();
  const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
  const sw = box.width / scale;
  const sh = box.height / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, Math.round(size * 0.6), Math.round(size * 0.5));
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return sum / (data.length / 4) / 255 > 0.58 ? "dark" : "light";
}

/**
 * The stories as prints scattered on a table, like the home: different sizes,
 * a little tilted, tucked under each other, each drifting at its own speed as
 * you scroll. Just the photo, the date and the title.
 *
 * Rest the pointer on one and it lifts off the table, straightens and fills
 * the screen; click to go in. Move off it, scroll, or press Escape and it
 * settles back. It only moves itself, never the page, so nothing else shifts.
 * On a phone (no hover) a tap goes straight in.
 */
export function StoryScatter({ stories }: { stories: ScatterStory[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [lift, setLift] = useState<CSSProperties | undefined>(undefined);
  const [tones, setTones] = useState<Record<number, Tone>>({});
  const timer = useRef<number | undefined>(undefined);
  const cards = useRef<(HTMLDivElement | null)[]>([]);

  const close = () => {
    window.clearTimeout(timer.current);
    setOpen(null);
    setLift(undefined);
  };

  const raise = (i: number) => {
    const el = cards.current[i];
    if (!el) return;
    // Its size without the tilt, and its center (a tilt turns around the center, so that stays put).
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const r = el.getBoundingClientRect();
    const room = { w: window.innerWidth * 0.94, h: window.innerHeight - TOP - BOTTOM };
    const s = Math.min(room.w / w, room.h / h);
    const dx = window.innerWidth / 2 - (r.left + r.width / 2);
    const dy = TOP + room.h / 2 - (r.top + r.height / 2);
    setOpen(i);
    setLift({ transform: `translate(${dx}px, ${dy}px) scale(${s})` });
  };

  // Scrolling or Escape puts it back on the table.
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, { passive: true, once: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const look = (i: number, img: HTMLImageElement) => {
    try {
      const tone = toneOf(img);
      setTones((t) => (t[i] === tone ? t : { ...t, [i]: tone }));
    } catch {
      // A photo the canvas can't read keeps the dark title.
    }
  };

  return (
    <div className="flex flex-col">
      {stories.map((story, i) => {
        const spot = SPOTS[i % SPOTS.length];
        const isOpen = open === i;
        const tone = tones[i] ?? "dark";
        return (
          <Motion
            key={story.href}
            effect="parallax"
            speed={spot.speed}
            // A lifted photo comes over everything else on the page (but under the menus).
            className={`relative w-[var(--wm)] ml-[var(--lm)] mt-[var(--mtm)] md:w-[var(--w)] md:ml-[var(--l)] md:mt-[var(--mt)] ${
              isOpen ? "z-40" : ""
            }`}
            style={
              {
                "--w": `${spot.w}vw`,
                "--l": `${spot.l}vw`,
                "--mt": i === 0 ? "0" : `${spot.mt}vw`,
                "--wm": `${spot.wm}vw`,
                "--lm": `${spot.lm}vw`,
                "--mtm": i === 0 ? "0" : `${spot.mtm}vw`,
              } as CSSProperties
            }
          >
            <div
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="relative transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={isOpen && lift ? lift : { transform: `rotate(${spot.rotate}deg)` }}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                window.clearTimeout(timer.current);
                timer.current = window.setTimeout(() => raise(i), INTENT);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== "mouse") return;
                window.clearTimeout(timer.current);
                if (isOpen) close();
              }}
            >
              <Link
                href={story.href}
                className="relative block w-full overflow-hidden"
                style={{ aspectRatio: spot.ratio, background: SHADES[i % SHADES.length], containerType: "inline-size" }}
              >
                {story.src && (
                  // eslint-disable-next-line @next/next/no-img-element -- cropped by its frame
                  <img
                    src={story.src}
                    alt=""
                    ref={(img) => {
                      if (img?.complete && img.naturalWidth && !(i in tones)) look(i, img);
                    }}
                    onLoad={(e) => look(i, e.currentTarget)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
                {/* The title right on the photo, no box and no shadow: dark or cream, whichever the photo needs. */}
                <div className={`absolute top-0 left-0 max-w-[88%] p-[4cqw] ${tone === "light" ? "text-crema" : "text-tinta"}`}>
                  <p className="text-[max(0.65rem,2.2cqw)] uppercase tracking-[0.02em] opacity-80">{story.date}</p>
                  <h2 className="mt-[1.5cqw] text-balance text-[max(1.3rem,7cqw)] leading-[0.88]">{story.title}</h2>
                </div>
              </Link>

              {story.fruit && (
                // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out over the photo's edge
                <img
                  src={story.fruit.src}
                  alt=""
                  aria-hidden
                  className={`pointer-events-none absolute transition-opacity duration-300 ${isOpen ? "opacity-0" : ""}`}
                  style={{ ...CORNERS[spot.fruit], width: story.fruit.width }}
                />
              )}
            </div>
          </Motion>
        );
      })}
    </div>
  );
}
