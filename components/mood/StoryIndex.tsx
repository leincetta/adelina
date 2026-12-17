"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { CardArt, type ScatterStory } from "@/components/mood/StoryScatter";

/**
 * The stories on a modular grid, on the cream: square cells (6 across on
 * desktop, 4 on tablets, 2 on phones) and one even gap, wide enough that
 * heavy photos can breathe (4vw, 20px on phones). Every card
 * takes a whole number of cells across and down, chosen from its photo's
 * shape (a very wide photo gets a wide module, a tall one a tall module) and
 * its weight (the newest is the biggest). The photo is never cropped: it
 * sits whole in its module, at the bottom left, as big as fits, and the module
 * is picked to match its shape so little cream is left over. The title and
 * date sit small under it, inside the module. The grid packs itself (dense), so
 * the edges stay even: cards are placed in the first spot they fit, then any
 * empty cell left is taken by the neighbor whose photo minds the new shape
 * least, as long as it still fills most of its module; otherwise the cell
 * stays cream, as breathing room.
 */

/** Cells across at each width: phones, tablets (md), desktop (lg). */
const COLS = { sm: 2, md: 4, lg: 6 } as const;

type Size = { c: number; r: number };

/** How many cells each card should roughly cover, newest first, on a 6-wide grid: the newest big, then a rhythm of small and medium. */
const AREA = [9, 2, 4, 2, 3, 4, 2, 6, 2, 3];

/** The caption under a photo (menu-sized type) takes this much of a cell's height. */
const CAPTION = 0.24;

/** The gap, as a share of a cell, at each width (4vw against cells of about 13vw, 22vw; 20px against about 157px). */
const GAP: Record<number, number> = { 2: 0.13, 4: 0.18, 6: 0.3 };

/** A module's room for its photo, width over height, in cells: the gaps it spans count, the caption doesn't. */
function roomOf(c: number, r: number, cols: number) {
  const g = GAP[cols] ?? 0.2;
  return (c + (c - 1) * g) / (r + (r - 1) * g - CAPTION);
}

/** How much of a module a whole photo fills (1 = exactly; a mismatch leaves cream). */
function fillOf(shape: number, c: number, r: number, cols: number) {
  const room = roomOf(c, r, cols);
  return Math.min(room / shape, shape / room);
}

/** A neighbor only grows into a hole if its photo still fills this much of the bigger module. */
const MIN_FILL = 0.8;

function shapeOf(story: ScatterStory) {
  if (!story.src) return 1; // a bright circle: square
  const [w, h] = (story.ratio ?? "4 / 5").split("/").map(Number);
  return w / h;
}

/**
 * The module (cells across × down) closest to a photo's shape, near the area
 * it should cover. A photo's room is its module minus the caption, so a 2×1
 * module suits a photo a little wider than 2:1.
 */
function modulesFor(shape: number, area: number, cols: number): Size[] {
  const all: (Size & { score: number })[] = [];
  for (let c = 1; c <= Math.min(cols, 4); c++) {
    for (let r = 1; r <= 4; r++) {
      if (fillOf(shape, c, r, cols) < MIN_FILL) continue;
      // The shape comes first (a photo should fill its module), then the size.
      all.push({ c, r, score: (1 - fillOf(shape, c, r, cols)) * 6 + Math.abs(Math.log((c * r) / area)) * 0.7 });
    }
  }
  all.sort((a, b) => a.score - b.score);
  // The best few: modules that suit the photo, to choose from when packing. Always at least one.
  return all.length ? all.slice(0, 4) : [{ c: 1, r: 1 }];
}

type Place = { x: number; y: number; c: number; r: number };

/**
 * Places cards on a grid `cols` wide. Each card has a few modules that suit
 * its photo; it takes the one that lands in the earliest free spot (reading
 * row by row), so gaps get filled as it goes. The first card (the newest)
 * keeps its best module, so it stays the big one. Then neighbors grow into
 * any hole left, if their photo still fills the bigger module.
 */
function pack(options: Size[][], shapes: number[], cols: number): Place[] {
  const grid: number[][] = [];
  const free = (x: number, y: number) => x >= 0 && x < cols && y >= 0 && (grid[y]?.[x] ?? -1) === -1;
  const take = (k: number, p: Place) => {
    for (let y = p.y; y < p.y + p.r; y++) {
      grid[y] ??= Array(cols).fill(-1);
      for (let x = p.x; x < p.x + p.c; x++) grid[y][x] = k;
    }
  };
  const firstFit = (size: Size): Place => {
    const c = Math.min(size.c, cols);
    for (let y = 0; ; y++) {
      for (let x = 0; x + c <= cols; x++) {
        let fits = true;
        for (let dy = 0; dy < size.r && fits; dy++) for (let dx = 0; dx < c && fits; dx++) fits = free(x + dx, y + dy);
        if (fits) return { x, y, c, r: size.r };
      }
    }
  };
  const places: Place[] = options.map((sizes, k) => {
    const tries = (k === 0 ? sizes.slice(0, 1) : sizes).map(firstFit);
    // Earliest spot wins; on a tie, the module that suits the photo best (they come best first).
    const p = tries.reduce((best, t) => (t.y * cols + t.x < best.y * cols + best.x ? t : best));
    take(k, p);
    return p;
  });
  const rows = grid.length;
  for (const row of grid) row.length = cols;
  // Fill the holes: grow a neighbor across a whole free strip, keeping it a rectangle.
  const misfit = (k: number, c: number, r: number) => 1 - fillOf(shapes[k], c, r, cols);
  for (let guard = 0; guard < 200; guard++) {
    let hole: [number, number] | undefined; // the first cell nobody has taken yet
    for (let y = 0; y < rows && !hole; y++) for (let x = 0; x < cols && !hole; x++) if (grid[y][x] === -1) hole = [x, y];
    if (!hole) break;
    let best: { k: number; p: Place; cost: number } | undefined;
    places.forEach((p, k) => {
      const tries: Place[] = [
        { ...p, c: p.c + 1 }, // grow right
        { ...p, x: p.x - 1, c: p.c + 1 }, // grow left
        { ...p, r: p.r + 1 }, // grow down
        { ...p, y: p.y - 1, r: p.r + 1 }, // grow up
      ];
      for (const t of tries) {
        if (t.x < 0 || t.y < 0 || t.x + t.c > cols || t.y + t.r > rows) continue;
        let ok = true;
        let covers = false;
        for (let y = t.y; y < t.y + t.r && ok; y++)
          for (let x = t.x; x < t.x + t.c && ok; x++) {
            const inside = x >= p.x && x < p.x + p.c && y >= p.y && y < p.y + p.r;
            if (inside) continue;
            if (grid[y][x] !== -1) ok = false;
            if (x === hole![0] && y === hole![1]) covers = true;
          }
        if (!ok || !covers || fillOf(shapes[k], t.c, t.r, cols) < MIN_FILL) continue;
        const cost = misfit(k, t.c, t.r) - misfit(k, p.c, p.r);
        if (!best || cost < best.cost) best = { k, p: t, cost };
      }
    });
    if (!best) {
      grid[hole[1]][hole[0]] = -2; // no neighbor fits: the cell stays cream
      continue;
    }
    places[best.k] = best.p;
    take(best.k, best.p);
  }
  return places;
}

export function StoryIndex({ stories }: { stories: ScatterStory[] }) {
  const shapes = stories.map(shapeOf);
  // The same cards at each width: fewer cells across means a smaller area to aim for.
  const at = (cols: number, scale: (area: number) => number) =>
    pack(
      shapes.map((shape, i) => modulesFor(shape, scale(AREA[i % AREA.length]), cols)),
      shapes,
      cols,
    );
  const layout = {
    sm: at(COLS.sm, (a) => Math.max(1, (a * COLS.sm) / COLS.lg + 1)),
    md: at(COLS.md, (a) => (a * COLS.md) / COLS.lg + 0.5),
    lg: at(COLS.lg, (a) => a),
  };
  return (
    <div className="px-5 sm:px-8 md:px-[4vw] [container-type:inline-size]">
      <div
        className="grid grid-cols-2 gap-5 [grid-auto-rows:calc((100cqw-20px)/2)] md:grid-cols-4 md:gap-[4vw] md:[grid-auto-rows:calc((100cqw-12vw)/4)] lg:grid-cols-6 lg:[grid-auto-rows:calc((100cqw-20vw)/6)]"
      >
        {stories.map((story, i) => (
          <Card key={story.href} story={story} i={i} places={{ sm: layout.sm[i], md: layout.md[i], lg: layout.lg[i] }} />
        ))}
      </div>
    </div>
  );
}

function Card({ story, i, places }: { story: ScatterStory; i: number; places: { sm: Place; md: Place; lg: Place } }) {
  // Where it sits at each width, as grid lines: column / span, row / span.
  const line = (p: Place) => [`${p.x + 1} / span ${p.c}`, `${p.y + 1} / span ${p.r}`];
  const [c, r] = line(places.sm);
  const [cm, rm] = line(places.md);
  const [cl, rl] = line(places.lg);
  const vars = { "--c": c, "--r": r, "--cm": cm, "--rm": rm, "--cl": cl, "--rl": rl } as CSSProperties;
  return (
    <Link
      href={story.href}
      className="flex min-h-0 min-w-0 flex-col [grid-column:var(--c)] [grid-row:var(--r)] md:[grid-column:var(--cm)] md:[grid-row:var(--rm)] lg:[grid-column:var(--cl)] lg:[grid-row:var(--rl)]"
      style={vars}
    >
      {/* The picture fills the module above the caption. */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {story.src ? (
          // eslint-disable-next-line @next/next/no-img-element -- the story's own photo, whole, in its module
          <img src={story.src} alt="" className="absolute inset-0 h-full w-full object-contain object-left-bottom" />
        ) : (
          // No photo: its bright circle, as big as the module allows, in the middle.
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="aspect-square h-full max-w-full">
              <CardArt story={story} i={i} ratio="1 / 1" />
            </div>
          </div>
        )}
      </div>
      {/* Small, under the picture: the title, then the date. */}
      <div className="shrink-0 pt-2">
        <h2 className="line-clamp-2 text-small font-medium leading-snug">{story.title}</h2>
        {story.date && <p className="text-small uppercase tracking-[0.02em] text-content-dim">{story.date}</p>}
      </div>
    </Link>
  );
}
