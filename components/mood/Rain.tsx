import type { CSSProperties, ReactNode } from "react";
import { LoreShape, type LoreKind } from "@/components/lore/LoreObject";
import { Motion } from "@/components/mood/Motion";
import { Ph } from "@/components/mood/MoodBoard";
import { cutoutVw, cutoutWidth, Deck, ratioOf, type Asset } from "@/lib/figma-photos";

/**
 * The home page's rain: plain photos and fruit scattered over
 * a tall stretch of page, each moving its own way as you scroll, while one
 * line of the manifesto holds still in the middle of the screen.
 *
 * The scatter is random but seeded, so it lands the same way every time
 * (and the same on the server and in the browser).
 */

const FRUIT: LoreKind[] = ["lemon", "berries", "cherry", "maracuya", "lemon-slice", "spoon", "cheese", "prosecco", "wrapped-sandwich"];
const RATIOS = ["3/4", "4/5", "1/1", "2/3", "4/3"];

/** A small seeded random generator (mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Drop =
  | { kind: "photo"; label: string; ratio: string; effect: "reveal" | "parallax"; speed: number; rotate: number; src?: string; video?: string; focus?: [number, number] }
  | { kind: "fruit"; fruit: LoreKind; spin: number; speed: number; rotate: number; src?: string; still?: boolean; size?: string };

interface Placed {
  drop: Drop;
  /** One of the extra fruit a page asked for: off on phones, where the words take the whole width. */
  extra?: boolean;
  left: number;
  top: number;
  width: number;
}

/**
 * Scatters drops over a 3-column grid of cells with jitter, so the rain is
 * dense but things rarely pile exactly on top of each other.
 */
/**
 * With real photos the rain is as long as they need: about two photos a row
 * (one and a half beside a lane), more rows if spacing leaves some out, and
 * every photo placed once. Without any it keeps the rows it was given, with
 * gray blocks standing in, or (placeholders off) fruit only, on one row.
 */
function scatter(
  seed: number,
  labels: string[],
  given: number,
  photos: Asset[],
  deck: Deck,
  drawn: boolean,
  placeholders: boolean,
  lane?: [number, number],
  extraFruit = 0,
): { placed: Placed[]; rows: number } {
  const real = photos.length > 0;
  const planned = real ? Math.max(1, Math.ceil(photos.length / (lane ? 1.5 : 2))) : placeholders ? given : 1;
  const rand = seeded(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  // Real photos, in order, each used once.
  let next = 0;
  const placed: Placed[] = [];
  let label = Math.floor(rand() * labels.length);

  // Photos sit apart: each keeps a clear gap from the others (sizes in vw; a
  // row is about 45 screen heights tall, and a screen height is taken as 0.6
  // of its width). Tops are counted in rows until the row count is known.
  const ROW = 27;
  /** How far (vw) a photo beside a lane may run off the edge of the screen. */
  const BLEED = 12;
  const GAP = 4;
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  const free = (b: { x: number; y: number; w: number; h: number }) =>
    boxes.every((o) => b.x + b.w + GAP <= o.x || o.x + o.w + GAP <= b.x || b.y + b.h + GAP <= o.y || o.y + o.h + GAP <= b.y);
  const inLane = (left: number, width: number) => Boolean(lane) && !(left + width < lane![0] || left > lane![1]);

  /**
   * Moves a falling thing out of the lane, toward the side it's nearer: a
   * spinning one keeps more room, since a turning box sweeps wider. It may run
   * off the screen's edge, up to half of it.
   */
  const clearOfLane = (left: number, width: number, still: boolean) => {
    if (!lane) return left;
    const pad = still ? 3 : 3 + width * 0.25;
    if (left + width / 2 < 50) return Math.max(-width / 2, Math.min(left, lane[0] - pad - width));
    return Math.min(100 - width / 2, Math.max(left, lane[1] + pad));
  };

  /** One fruit (or a loose handful of a small one) falling from about here. */
  const dropFruit = (baseLeft: number, top: number) => {
    // Dealt from the page's deck, so the same fruit doesn't fall twice close together.
    const card = deck.deal();
    const cut = card?.[0];
    const guess = 5 + rand() * 5;
    // Real things keep their real size (one scale for all, see CM); beside a
    // lane one that doesn't fit runs off the screen's edge instead of shrinking.
    const width = cutoutVw(cut) ?? guess;
    const left = clearOfLane(baseLeft + rand() * 10, width, Boolean(cut?.tags.includes("still")));
    rand(); // (once decided whether it fell in front of the words; kept so every page's scatter stays put)
    // No fruit for this page (a story whose flavors have none): leave the gap rather than draw one.
    if (!cut && !drawn) return;
    const tumble = () => ({ spin: (rand() < 0.5 ? -1 : 1) * (120 + rand() * 260), speed: 0.6 + rand() * 1.4, rotate: rand() * 60 - 30 });
    if (cut?.tags.includes("many")) {
      // Small things (a pistachio) fall as a loose handful: each one its own
      // drop, with its own spin and speed, so they tumble apart.
      const group = card!;
      const count = 3 + Math.floor(rand() * 3);
      for (let k = 0; k < count; k++) {
        const piece = pick(group);
        const w = cutoutVw(piece) ?? width * 0.45;
        placed.push({
          left: clearOfLane(Math.min(left + rand() * 12 - 4, 96), w, false),
          top: top + rand() * 0.13 - 0.02,
          width: w,
          drop: { kind: "fruit", fruit: pick(FRUIT), ...tumble(), src: piece.src, size: cutoutWidth(piece) },
        });
      }
    } else {
      placed.push({
        left,
        top,
        width,
        drop: { kind: "fruit", fruit: pick(FRUIT), ...tumble(), src: cut?.src, still: cut?.tags.includes("still"), size: cutoutWidth(cut) },
      });
    }
  };

  let row = 0;
  for (; row < planned || (real && next < photos.length && row < planned + 4); row++) {
    for (let col = 0; col < 3; col++) {
      const roll = rand();
      const baseLeft = col * 33 + rand() * 12 - 2;
      const top = row + rand() * 0.7;
      // With photos still to place and few cells left, a cell takes a photo.
      const cellsLeft = (planned - row) * 3 - col;
      const wantPhoto = real ? next < photos.length && (roll < 0.72 || photos.length - next >= cellsLeft * 0.7) : placeholders && roll < 0.72;

      if (wantPhoto || (real && roll < 0.72)) {
        // A plain photo: no frame, nothing laid over it. Each real photo is
        // used once; once they're all placed the spot stays empty.
        if (!wantPhoto) continue;
        const asset = photos[next];
        const ratio = asset ? ratioOf(asset) : pick(RATIOS);
        const [rw, rh] = ratio.split("/").map(Number);
        // Clearly different sizes, as on Stories and Flavors: small, medium,
        // large, or as big as the room allows.
        // Beside a lane they're big, for impact: they may run off the screen's
        // edge (BLEED) but never into the lane.
        const side = lane ? (col === 1 ? (rand() < 0.5 ? 0 : 2) : col) : col;
        // A photo with faces stays whole on screen, so no face is cut by the edge.
        const bleed = asset?.focus ? 0 : BLEED;
        const room = lane ? (side === 0 ? lane[0] - 3 : 97 - lane[1]) + bleed : 34;
        const width = room * pick([0.55, 0.72, 0.86, 1]);
        // Try a few spots near this cell for one that keeps clear of the others.
        let spot: { left: number; top: number } | undefined;
        for (let tries = 0; tries < 6 && !spot; tries++) {
          const left = lane
            ? side === 0
              ? lane[0] - 2 - width - rand() * Math.max(0, lane[0] - 2 + bleed - width)
              : lane[1] + 2 + rand() * Math.max(0, 98 + bleed - lane[1] - 2 - width)
            : Math.max(0, Math.min(baseLeft + (tries ? rand() * 20 - 10 : 0), 100 - width));
          const y = top + (tries ? rand() * 0.3 : 0);
          const box = { x: left, y: y * ROW, w: width, h: (width * rh) / rw };
          if (!inLane(left, width) && free(box)) {
            spot = { left, top: y };
            boxes.push(box);
          }
        }
        if (!spot) continue;
        next++;
        placed.push({
          left: spot.left,
          top: spot.top,
          width,
          drop: {
            kind: "photo",
            // A caption from Notion names the photo; otherwise the page's own labels.
            label: asset?.caption ?? labels[label++ % labels.length],
            ratio,
            src: asset?.src,
            video: asset?.video,
            focus: asset?.focus,
            // Always shown whole: no reveal (the roll stays, so every scatter keeps its place).
            effect: rand() < 0.4 ? "parallax" : "parallax",
            // Close speeds, so photos drifting past each other keep their gap.
            speed: rand() * 1.1 - 0.1,
            rotate: rand() < 0.5 ? 0 : rand() * 6 - 3,
          },
        });
      } else {
        dropFruit(baseLeft, top);
      }
    }
    // More fruit where the page asks for it: down the sides, clear of the lane.
    const extra = Math.floor(extraFruit) + (rand() < extraFruit % 1 ? 1 : 0);
    for (let k = 0; k < extra; k++) {
      const left = lane
        ? rand() < 0.5
          ? rand() * Math.max(0, lane[0] - 14)
          : lane[1] + 4 + rand() * Math.max(0, 96 - lane[1] - 14)
        : rand() * 90;
      const from = placed.length;
      dropFruit(left, row + rand() * 0.9);
      for (let j = from; j < placed.length; j++) placed[j].extra = true;
    }
  }
  // Rows counted, tops become a share of the section's height.
  const rows = Math.max(1, row);
  return { placed: placed.map((d) => ({ ...d, top: Math.min(96, (d.top / rows) * 92) })), rows };
}

function DropView({ placed, index, lane }: { placed: Placed; index: number; lane?: [number, number] }) {
  const { drop } = placed;
  // Beside a lane, a fruit can't be wider than the room between it and the
  // words, with a margin for its turning (a spinning box sweeps wider).
  const style: CSSProperties = {
    left: `${placed.left}%`,
    top: `${placed.top}%`,
    // Cut-outs with a real size are drawn to one shared scale (see CM); the rest guess.
    width:
      drop.kind === "fruit"
        ? (drop.size ?? `max(${drop.src ? placed.width * 1.8 : placed.width}%, ${drop.src ? "5rem" : "2.75rem"})`)
        : `max(${placed.width}%, 7.5rem)`,
  };

  if (drop.kind === "photo") {
    return (
      // Photos sit above the fruit: a falling fruit never covers someone's face.
      <Motion effect={drop.effect} speed={drop.speed} rotate={drop.rotate} className="absolute z-[1]" style={style}>
        <Ph ratio={drop.ratio} label={drop.label} src={drop.src} video={drop.video} focus={drop.focus} tone={index} round />
      </Motion>
    );
  }
  return (
    // Things that can't roll (powder, a cup), tagged "still" in Figma, float upright instead of tumbling.
    // Beside a lane nothing drifts sideways, so nothing can wander into the words.
    <Motion effect={drop.still ? (lane ? "parallax" : "drift") : "fall"} spin={drop.still ? 0 : drop.spin} speed={drop.speed} rotate={drop.still ? 0 : drop.rotate} className="absolute" style={style}>
      {drop.src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out from the Figma Assets page
        <img src={drop.src} alt="" className="w-full" />
      ) : (
        <LoreShape item={{ kind: drop.fruit, depth: "front", x: 0, y: 0, w: 100 }} />
      )}
    </Motion>
  );
}

/**
 * On a phone the words take the whole width, so a rain's photos can't sit
 * beside them: they come after the words instead, as big circles stacked down
 * the screen, left and right, overlapping a little. Phones only.
 */
export function PhonePhotos({ photos, seed }: { photos: Asset[]; seed: number }) {
  const rand = seeded(seed * 7 + 3);
  const real = photos.filter((p) => p.src && !p.cutout);
  if (!real.length) return null;
  return (
    <div aria-hidden className="pointer-events-none relative z-10 pt-4 pb-6 md:hidden">
      {real.map((photo, i) => {
        const width = [62, 74, 86][Math.floor(rand() * 3)];
        // A photo with faces stays whole on screen; the rest may run off the edge.
        const out = photo.focus ? -4 : 8 + rand() * 6;
        const side = i % 2 === 0 ? { marginLeft: `${-out}vw` } : { marginLeft: `${100 - width + out}vw` };
        return (
          // Held still, so nothing slides into the words next to them.
          <div key={photo.src} className={i ? "relative -mt-[14vw]" : "relative"} style={{ width: `${width}vw`, ...side }}>
            <Ph ratio="1 / 1" label={photo.caption ?? ""} src={photo.src} video={photo.video} focus={photo.focus} tone={i} round />
          </div>
        );
      })}
    </div>
  );
}

interface RainProps {
  /** Different seeds scatter differently. */
  seed: number;
  /** What the gray photo blocks should become. */
  labels: string[];
  /** How many rows of drops when there are no real photos; each row adds about half a screen. With photos, the rain is as long as they need. */
  rows?: number;
  /** The line that holds still while the rain falls past. */
  children?: ReactNode;
  className?: string;
  /** Real photos for the photo, polaroid and scoop drops. Gray blocks until there are some. */
  photos?: Asset[];
  /** Transparent cut-outs that fall instead of the drawn fruit (the drawings are only a fallback when there are none). */
  cutouts?: Asset[];
  /** One deck shared by every rain on the page, so fruit doesn't repeat from one to the next. */
  deck?: Deck;
  /** Draw fruit when there are no cut-outs (the default). Off for a story: only its own fruit, or none. */
  drawn?: boolean;
  /**
   * A clear lane down the middle, from and to (% of the width), for a
   * paragraph: nothing falls there, so the words sit on the cream with no box
   * behind them. On a phone, where the words take the whole width, only the
   * fruit stays.
   */
  lane?: [number, number];
  /** Gray blocks where photos would go, when there are none. Off on a page that has real photos elsewhere. */
  placeholders?: boolean;
  /**
   * The words scroll with the page instead of holding still in the middle: the
   * children are laid out in the rain as they are (and set its height), and
   * the photos and fruit are spread over that height, behind them.
   */
  flow?: boolean;
  /** Extra fruit to drop in each row, on top of what falls between the photos (1.5 = one or two). */
  extraFruit?: number;
  /** With a lane, phones get the photos after the words (PhonePhotos). Off where the page places them itself. */
  phonePhotos?: boolean;
}

export function Rain({ seed, labels, rows: given = 4, children, className = "", photos = [], cutouts = [], deck, drawn = true, lane, placeholders = true, flow = false, extraFruit = 0, phonePhotos = true }: RainProps) {
  const { placed: scattered, rows } = scatter(seed, labels, given, photos, deck ?? new Deck(cutouts), drawn, placeholders, lane, extraFruit);
  // A photo stays whole inside its own section: the next part may have a solid
  // background and would cut it off. Heights are in screen heights, taking a
  // screen as at most 2.4 times wider than tall, plus room for its parallax.
  const tall = rows * 45 + 60;
  const placed = flow
    ? scattered
    : scattered.map((d) => {
        if (d.drop.kind !== "photo") return d;
        const [rw, rh] = d.drop.ratio.split("/").map(Number);
        const high = Math.max(d.width, 9.4) * (rh / rw) * 2.4 + 18;
        return { ...d, top: Math.max(0, Math.min(d.top, ((tall - high) / tall) * 100)) };
      });
  const drops = placed
    // Nothing falls: no fruit, no cut-outs. Only photos, clear of the words.
    .filter((d) => d.drop.kind !== "fruit")
    // Fruit keeps an extra 3% from the lane: it spins, and a turning box sweeps wider than it is.
    .filter((d) => {
      if (!lane) return true;
      const fruit = d.drop.kind === "fruit";
      // Real-size cut-outs were already set clear of the lane; guessed ones draw up to 1.8 times their width.
      const w = d.drop.kind === "fruit" && !d.drop.size ? d.width * 1.8 : d.width;
      const pad = fruit ? 2 : 0;
      return d.left + w < lane[0] - pad || d.left > lane[1] + pad;
    });
  // With a lane, a phone keeps only the fruit: everything else would sit under the words.
  // Phones keep no falling fruit, and with a lane no photos either (they come after the words, PhonePhotos).
  const hide = (d: Placed) => (d.drop.kind === "fruit" || lane ? "contents max-md:hidden" : "contents");
  return (
    // On a phone, a lane's words don't hold still: they come, then the photos after them.
    <section
      className={`relative ${!flow ? (lane ? "max-md:!h-auto md:h-[var(--rain-h)]" : "h-[var(--rain-h)]") : ""} ${className}`}
      style={flow ? undefined : ({ "--rain-h": `${rows * 45 + 60}svh` } as CSSProperties)}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
        {/* Everything falls behind the words: no photo or fruit ever covers text. */}
        {drops.map((d, i) => (
            <div key={i} className={hide(d)}>
              <DropView placed={d} index={i} lane={lane} />
            </div>
          ))}
      </div>

      {children && flow && <div className="relative z-20">{children}</div>}
      {children && !flow && (
        <div className={`pointer-events-none sticky top-0 z-20 flex h-svh items-center justify-center px-5 text-center sm:px-8 ${lane ? "max-md:static max-md:h-auto max-md:pt-16 max-md:pb-2" : ""}`}>
          {/* With a lane, the words stay inside it (less a margin), so no photo beside it ever touches them. */}
          <div
            className={`pointer-events-auto ${lane ? "md:max-w-[var(--lane-w)]" : ""}`}
            style={lane ? ({ "--lane-w": `${lane[1] - lane[0] - 4}vw` } as CSSProperties) : undefined}
          >
            {children}
          </div>
        </div>
      )}
      {lane && phonePhotos && <PhonePhotos photos={photos} seed={seed} />}
    </section>
  );
}
