"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { nudge, track } from "@/components/mood/Motion";

/**
 * The home as a loose masonry, like pages of a scrapbook: photos in their own
 * shapes and clearly different sizes, small notes and words set beside them,
 * each shifted a little left or right and dropped a little lower or higher,
 * with plenty of room around everything. Nothing moves, and nothing touches.
 */

export interface PileItem {
  key: string;
  node: ReactNode;
  /** Its height, roughly, in widths of a column: how the columns are balanced. */
  h: number;
  kind: "text" | "photo";
}

/** How much lower than the one before each tile sits, in vw: the looseness. */
const DROP = [0, 1.5, 0.5, 2.5, 1, 0, 2, 0.5];
/** How much lower each column starts than the first, in vw: just enough that the rows don't line up. */
const OFFSET = [0, 3, 1.5, 4, 2];

/** What the browser measured for one layout: each tile's real height, and the page's spacing, all in px. */
interface Measured {
  n: number;
  h: Record<string, number>;
  /** One vw, the gap between tiles, and how much lower each column starts. */
  vw: number;
  gap: number;
  offset: number[];
}

/**
 * Deals the tiles to columns in order, each to the one that ends highest so
 * far, so the reading order runs across and down and the columns fill up
 * together, like a puzzle, with no column running on alone beside empty space.
 * Until the browser has measured the tiles, it goes by their rough heights.
 */
function columnsOf(items: PileItem[], n: number, m: Measured | null): PileItem[][] {
  const cols: PileItem[][] = Array.from({ length: n }, () => []);
  const end = m ? [...m.offset] : OFFSET.slice(0, n).map((o) => o / 30);
  items.forEach((item, i) => {
    const c = end.indexOf(Math.min(...end));
    cols[c].push(item);
    const drop = DROP[i % DROP.length];
    end[c] += m ? (m.h[item.key] ?? 0) + m.gap + drop * m.vw : item.h + drop / 30 + 0.1;
  });
  return cols;
}

/**
 * Three columns on a wide screen, two on a tablet, one on a phone, packed
 * close like the pages of a scrapbook: small gaps, and only a slight stagger.
 */
/**
 * `drift`: the columns drift a little at their own speeds as you scroll. On everywhere; `drift={false}` holds a pile still.
 * `small`: many small photos with a lot of room around them: five columns on a wide screen, three on a tablet, two on a phone.
 */
export function Pile({ items, drift = true, small = false }: { items: PileItem[]; drift?: boolean; small?: boolean }) {
  const two = useRef<HTMLDivElement>(null);
  const three = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  // Each tile's drop goes by its place in the reading order, the same as when it was dealt.
  const order = new Map(items.map((item, i) => [item.key, i]));

  // Within one layout every column is as wide, so a tile's height doesn't depend on which column it lands in.
  useEffect(() => {
    const roots = [two.current, three.current, one.current].filter((r): r is HTMLDivElement => Boolean(r));
    const measure = () => {
      const root = roots.find((r) => r.offsetParent);
      if (!root) return;
      const h: Record<string, number> = {};
      root.querySelectorAll<HTMLElement>("[data-key]").forEach((el) => (h[el.dataset.key!] = el.offsetHeight));
      const cols = [...root.children] as HTMLElement[];
      const gap = parseFloat(getComputedStyle(cols[0]).rowGap) || 0;
      const offset = cols.map((c) => parseFloat(getComputedStyle(c).paddingTop) || 0);
      const next = { n: cols.length, h, vw: window.innerWidth / 100, gap, offset };
      setMeasured((old) =>
        old && old.n === next.n && old.vw === next.vw && Object.keys(h).every((k) => Math.abs((old.h[k] ?? 0) - h[k]) < 2)
          ? old
          : next,
      );
    };
    const observer = new ResizeObserver(measure);
    roots.forEach((r) => {
      observer.observe(r);
      r.querySelectorAll("img").forEach((img) => img.addEventListener("load", measure));
    });
    return () => observer.disconnect();
  }, []);

  const of = (n: number) => columnsOf(items, n, measured?.n === n ? measured : null);
  return (
    <div className="px-6 sm:px-10 md:px-[5vw]">
      {small ? (
        <>
          <Columns ref={three} order={order} cols={of(5)} drift={drift} gap="gap-[6vw]" className="hidden lg:flex lg:gap-[4.5vw]" />
          <Columns ref={two} order={order} cols={of(3)} drift={drift} gap="gap-[7vw]" className="hidden md:flex md:gap-[6vw] lg:hidden" />
          <Columns ref={one} order={order} cols={of(2)} gap="gap-[14vw]" className="flex gap-[9vw] md:hidden" />
        </>
      ) : (
        <>
          <Columns ref={three} order={order} cols={of(3)} drift={drift} className="hidden lg:flex lg:gap-[3vw]" />
          <Columns ref={two} order={order} cols={of(2)} drift={drift} className="hidden md:flex md:gap-[4vw] lg:hidden" />
          <Columns order={order} cols={[items]} className="flex md:hidden" />
        </>
      )}
    </div>
  );
}

/**
 * How far (px) each column drifts against the scroll, by how many columns there
 * are: neighbors at different speeds, so the page breathes a little as you go.
 * A whole column moves as one, so nothing inside it ever gets closer; one
 * column alone (a phone) stays still.
 */
const DRIFT: Record<number, number[]> = { 2: [-22, 22], 3: [-26, 18, -10], 5: [-24, 16, -8, 22, -14] };

function Columns({
  cols,
  order,
  className,
  ref,
  drift = false,
  gap = "gap-[12vw] md:gap-[3vw]",
}: {
  cols: PileItem[][];
  order: Map<string, number>;
  className: string;
  ref?: Ref<HTMLDivElement>;
  drift?: boolean;
  /** Room between tiles down a column. */
  gap?: string;
}) {
  const columns = useRef<(HTMLDivElement | null)[]>([]);
  const n = cols.length;
  useEffect(() => {
    if (!drift) return;
    const stops = columns.current.slice(0, n).map((el, c) => (el ? nudge(el, DRIFT[n]?.[c] ?? 0) : () => {}));
    return () => stops.forEach((stop) => stop());
  }, [n, drift]);
  return (
    <div ref={ref} className={`items-start ${className}`}>
      {cols.map((col, c) => (
        <div
          key={c}
          ref={(el) => {
            columns.current[c] = el;
          }}
          className={`flex min-w-0 flex-1 flex-col ${gap} md:pt-[var(--offset)]`}
          style={{ "--offset": `${OFFSET[c] ?? 0}vw` } as CSSProperties}
        >
          {col.map((item) => (
            <div
              key={item.key}
              data-key={item.key}
              data-kind={item.kind}
              className="md:mt-[var(--drop)]"
              style={{ "--drop": `${DROP[(order.get(item.key) ?? 0) % DROP.length]}vw` } as CSSProperties}
            >
              {item.node}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * One word as wide as the screen (GELATO), the only thing on the page that
 * big, over a video filling the whole screen behind it (gelato churning, then
 * scooped, then carried out on its tray).
 */
export function FullWord({ text, video, poster }: { text?: string; video?: string; poster?: string }) {
  const [size, setSize] = useState<number | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  // Scrolling down, the video fades away into the cream, gone by the time most of it has scrolled past.
  useEffect(() => {
    const el = screen.current;
    if (!el || !video) return;
    return track(el, (_p, rect) => {
      if (film.current) film.current.style.opacity = String(1 - Math.max(0, Math.min(1, -rect.top / (rect.height * 0.75))));
    });
  }, [video]);
  // iPhone Safari can refuse to start a video on its own (Low Power Mode, Data Saver) and shows its play button.
  // Ask again once it's ready, and again at the first touch or scroll, which counts as the visitor starting it.
  useEffect(() => {
    const v = film.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    const go = () => {
      if (v.paused) v.play().catch(() => {});
    };
    go();
    v.addEventListener("canplay", go);
    const events = ["touchstart", "scroll", "click"] as const;
    events.forEach((e) => window.addEventListener(e, go, { passive: true }));
    v.addEventListener("playing", () => events.forEach((e) => window.removeEventListener(e, go)), { once: true });
    return () => {
      v.removeEventListener("canplay", go);
      events.forEach((e) => window.removeEventListener(e, go));
    };
  }, [video]);
  useEffect(() => {
    if (!text) return;
    const measure = () => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = `100px ${getComputedStyle(document.body).fontFamily}`;
      setSize(Math.min((0.9 * window.innerWidth * 100) / ctx.measureText(text.toUpperCase()).width, 0.6 * window.innerHeight));
    };
    document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);
  return (
    // With its video: the whole first screen. Without it: the word alone on the cream, at the top, the pile right under it.
    // With no word (the home, where the header's logo sits huge in the middle instead): the whole first screen too.
    <div ref={screen} className={`relative flex items-center justify-center overflow-hidden ${video || !text ? "h-svh" : "pt-36 pb-[8vw] md:pt-[16svh]"}`}>
      {video && (
        <>
          <video ref={film} src={video} poster={poster} autoPlay loop muted playsInline disablePictureInPicture disableRemotePlayback preload="auto" aria-hidden className="no-play-button absolute inset-0 h-full w-full object-cover" />
          {/* Its bottom edge melts into the cream: no line where the video ends. */}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-b from-transparent to-surface" />
        </>
      )}
      {text && (
        <div className="relative">
          <p className="whitespace-nowrap uppercase leading-[0.8] tracking-[-0.02em]" style={{ fontSize: size ?? "22vw" }}>
            {text}
          </p>
        </div>
      )}
    </div>
  );
}
