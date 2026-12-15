import type { CSSProperties, ReactNode } from "react";
import { LoreShape, type LoreKind } from "@/components/lore/LoreObject";
import { Merge, Motion } from "@/components/mood/Motion";
import { Ph } from "@/components/mood/MoodBoard";
import { cutoutWidth, Deck, ratioOf, type Asset } from "@/lib/figma-photos";

/**
 * The home page's rain: photos, fruit, polaroids and scoops scattered over
 * a tall stretch of page, each moving its own way as you scroll, while one
 * line of the manifesto holds still in the middle of the screen.
 *
 * The scatter is random but seeded, so it lands the same way every time
 * (and the same on the server and in the browser).
 */

const FRUIT: LoreKind[] = ["lemon", "berries", "cherry", "maracuya", "lemon-slice", "spoon", "cheese", "prosecco", "wrapped-sandwich"];
const ACCENTS = [
  "var(--color-frutilla)",
  "var(--color-limon)",
  "var(--color-maracuya)",
  "var(--color-pistacho)",
  "var(--color-celeste)",
  "var(--color-sandia)",
];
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
  | { kind: "photo"; label: string; ratio: string; effect: "reveal" | "parallax"; speed: number; rotate: number; src?: string }
  | { kind: "polaroid"; caption: string; speed: number; rotate: number; accent: string; src?: string }
  | { kind: "merge"; label: string; accent: string; src?: string }
  | { kind: "fruit"; fruit: LoreKind; spin: number; speed: number; rotate: number; src?: string; still?: boolean; size?: string };

interface Placed {
  drop: Drop;
  left: number;
  top: number;
  width: number;
  /** In front of the manifesto line (small things only) or behind it. */
  front: boolean;
}

/**
 * Scatters drops over a 3-column grid of cells with jitter, so the rain is
 * dense but things rarely pile exactly on top of each other.
 */
function scatter(seed: number, labels: string[], captions: string[], rows: number, photos: Asset[], deck: Deck, drawn: boolean): Placed[] {
  const rand = seeded(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  // Real photos, when the Figma topics have some: each drop takes the next one.
  let next = Math.floor(rand() * Math.max(1, photos.length));
  const photo = () => (photos.length ? photos[next++ % photos.length] : undefined);
  const placed: Placed[] = [];
  let label = Math.floor(rand() * labels.length);
  let caption = Math.floor(rand() * captions.length);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < 3; col++) {
      const roll = rand();
      const baseLeft = col * 33 + rand() * 12 - 2;
      const top = ((row + rand() * 0.7) / rows) * 92;

      if (roll < 0.45) {
        const width = 16 + rand() * 16;
        const real = photo();
        placed.push({
          left: Math.min(baseLeft, 100 - width),
          top,
          width,
          front: false,
          drop: {
            kind: "photo",
            label: labels[label++ % labels.length],
            ratio: real ? ratioOf(real) : pick(RATIOS),
            src: real?.src,
            effect: rand() < 0.4 ? "reveal" : "parallax",
            speed: rand() * 3.2 - 1.2,
            rotate: rand() < 0.5 ? 0 : rand() * 8 - 4,
          },
        });
      } else if (roll < 0.6) {
        placed.push({
          left: Math.min(baseLeft, 80),
          top,
          width: 14 + rand() * 6,
          front: false,
          drop: { kind: "polaroid", caption: captions[caption++ % captions.length], speed: rand() * 2 - 0.5, rotate: rand() * 16 - 8, accent: pick(ACCENTS), src: photo()?.src },
        });
      } else if (roll < 0.72) {
        placed.push({
          left: Math.min(baseLeft, 76),
          top,
          width: 18 + rand() * 6,
          front: false,
          drop: { kind: "merge", label: labels[label++ % labels.length], accent: pick(ACCENTS), src: photo()?.src },
        });
      } else {
        // Dealt from the page's deck, so the same fruit doesn't fall twice close together.
        const card = deck.deal();
        const cut = card?.[0];
        const left = baseLeft + rand() * 10;
        const width = 5 + rand() * 5;
        const front = rand() < 0.35;
        // No fruit for this page (a story whose flavors have none): leave the gap rather than draw one.
        if (!cut && !drawn) continue;
        const tumble = () => ({ spin: (rand() < 0.5 ? -1 : 1) * (120 + rand() * 260), speed: 0.6 + rand() * 1.4, rotate: rand() * 60 - 30 });
        if (cut?.tags.includes("many")) {
          // Small things (a pistachio) fall as a loose handful: each one its own
          // drop, with its own spin and speed, so they tumble apart.
          const group = card!;
          const count = 3 + Math.floor(rand() * 3);
          for (let k = 0; k < count; k++) {
            const piece = pick(group);
            placed.push({
              left: Math.min(left + rand() * 12 - 4, 96),
              top: Math.min(top + rand() * (12 / rows) - 2, 96),
              width: width * 0.45,
              front,
              drop: { kind: "fruit", fruit: pick(FRUIT), ...tumble(), src: piece.src, size: cutoutWidth(piece) },
            });
          }
        } else {
          placed.push({
            left,
            top,
            width,
            front,
            drop: { kind: "fruit", fruit: pick(FRUIT), ...tumble(), src: cut?.src, still: cut?.tags.includes("still"), size: cutoutWidth(cut) },
          });
        }
      }
    }
  }
  return placed;
}

function DropView({ placed, index }: { placed: Placed; index: number }) {
  const { drop } = placed;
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
      <Motion effect={drop.effect} speed={drop.speed} rotate={drop.rotate} className="absolute" style={style}>
        <Ph ratio={drop.ratio} label={drop.label} src={drop.src} tone={index} />
      </Motion>
    );
  }
  if (drop.kind === "polaroid") {
    return (
      <Motion effect="drift" speed={drop.speed} spin={6} rotate={drop.rotate} className="absolute" style={{ ...style, "--s-accent": drop.accent } as CSSProperties}>
        <LoreShape item={{ kind: "polaroid", depth: "front", x: 0, y: 0, w: 100, caption: drop.caption, image: drop.src }} />
      </Motion>
    );
  }
  if (drop.kind === "merge") {
    return (
      <Merge
        className="absolute"
        style={{ ...style, "--s-accent": drop.accent } as CSSProperties}
        base={<Ph ratio="4/5" label={drop.label} src={drop.src} tone={index + 1} />}
        overlay={<LoreShape item={{ kind: "scoop", depth: "front", x: 0, y: 0, w: 100 }} />}
      />
    );
  }
  return (
    // Things that can't roll (powder, a cup), tagged "still" in Figma, float upright instead of tumbling.
    <Motion effect={drop.still ? "drift" : "fall"} spin={drop.still ? 0 : drop.spin} speed={drop.speed} rotate={drop.still ? 0 : drop.rotate} className="absolute" style={style}>
      {drop.src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out from the Figma Assets page
        <img src={drop.src} alt="" className="w-full" />
      ) : (
        <LoreShape item={{ kind: drop.fruit, depth: "front", x: 0, y: 0, w: 100 }} />
      )}
    </Motion>
  );
}

interface RainProps {
  /** Different seeds scatter differently. */
  seed: number;
  /** What the gray photo blocks should become. */
  labels: string[];
  /** Polaroid captions. */
  captions: string[];
  /** How many rows of drops; each row adds about half a screen. */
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
  /** Keep everything behind the line, so a paragraph held in the middle stays readable. */
  behind?: boolean;
  /**
   * A clear lane down the middle, from and to (% of the width), for a
   * paragraph: nothing falls there, so the words sit on the cream with no box
   * behind them. On a phone, where the words take the whole width, only the
   * fruit stays.
   */
  lane?: [number, number];
}

export function Rain({ seed, labels, captions, rows = 4, children, className = "", photos = [], cutouts = [], deck, drawn = true, behind = false, lane }: RainProps) {
  const drops = scatter(seed, labels, captions, rows, photos, deck ?? new Deck(cutouts), drawn)
    .map((d) => (behind || lane ? { ...d, front: false } : d))
    .filter((d) => !lane || d.left + d.width * (d.drop.kind === "fruit" ? 1.8 : 1) < lane[0] || d.left > lane[1]);
  // With a lane, a phone keeps only the fruit: everything else would sit under the words.
  const hide = (d: Placed) => (lane && d.drop.kind !== "fruit" ? "contents max-md:hidden" : "contents");
  return (
    <section className={`relative ${className}`} style={{ height: `${rows * 45 + 60}svh` }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
        {drops
          .filter((d) => !d.front)
          .map((d, i) => (
            <div key={i} className={hide(d)}>
              <DropView placed={d} index={i} />
            </div>
          ))}
      </div>

      {children && (
        <div className="pointer-events-none sticky top-0 z-20 flex h-svh items-center justify-center px-5 text-center sm:px-8">
          <div className="pointer-events-auto">{children}</div>
        </div>
      )}

      <div aria-hidden className="pointer-events-none absolute inset-0 z-30">
        {drops
          .filter((d) => d.front)
          .map((d, i) => (
            <DropView key={i} placed={d} index={i} />
          ))}
      </div>
    </section>
  );
}
