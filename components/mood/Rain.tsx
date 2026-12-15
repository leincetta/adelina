import type { CSSProperties, ReactNode } from "react";
import { LoreShape, type LoreKind } from "@/components/lore/LoreObject";
import { Merge, Motion } from "@/components/mood/Motion";
import { Ph } from "@/components/mood/MoodBoard";
import { figmaPhoto } from "@/lib/figma-photos";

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
  | { kind: "photo"; label: string; ratio: string; effect: "reveal" | "parallax"; speed: number; rotate: number }
  | { kind: "polaroid"; caption: string; speed: number; rotate: number; accent: string }
  | { kind: "merge"; label: string; accent: string }
  | { kind: "fruit"; fruit: LoreKind; spin: number; speed: number; rotate: number };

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
function scatter(seed: number, labels: string[], captions: string[], rows: number): Placed[] {
  const rand = seeded(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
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
        placed.push({
          left: Math.min(baseLeft, 100 - width),
          top,
          width,
          front: false,
          drop: {
            kind: "photo",
            label: labels[label++ % labels.length],
            ratio: pick(RATIOS),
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
          drop: { kind: "polaroid", caption: captions[caption++ % captions.length], speed: rand() * 2 - 0.5, rotate: rand() * 16 - 8, accent: pick(ACCENTS) },
        });
      } else if (roll < 0.72) {
        placed.push({
          left: Math.min(baseLeft, 76),
          top,
          width: 18 + rand() * 6,
          front: false,
          drop: { kind: "merge", label: labels[label++ % labels.length], accent: pick(ACCENTS) },
        });
      } else {
        placed.push({
          left: baseLeft + rand() * 10,
          top,
          width: 5 + rand() * 5,
          front: rand() < 0.35,
          drop: { kind: "fruit", fruit: pick(FRUIT), spin: (rand() < 0.5 ? -1 : 1) * (120 + rand() * 260), speed: 0.6 + rand() * 1.4, rotate: rand() * 60 - 30 },
        });
      }
    }
  }
  return placed;
}

function DropView({ placed, index, scope }: { placed: Placed; index: number; scope?: string }) {
  const { drop } = placed;
  const style: CSSProperties = {
    left: `${placed.left}%`,
    top: `${placed.top}%`,
    width: drop.kind === "fruit" ? `max(${placed.width}%, 2.75rem)` : `max(${placed.width}%, 7.5rem)`,
  };

  if (drop.kind === "photo") {
    return (
      <Motion effect={drop.effect} speed={drop.speed} rotate={drop.rotate} className="absolute" style={style}>
        <Ph ratio={drop.ratio} label={drop.label} tone={index} slot={scope && `${scope} / Rain / ${drop.label}`} />
      </Motion>
    );
  }
  if (drop.kind === "polaroid") {
    return (
      <Motion effect="drift" speed={drop.speed} spin={6} rotate={drop.rotate} className="absolute" style={{ ...style, "--s-accent": drop.accent } as CSSProperties}>
        <LoreShape item={{ kind: "polaroid", depth: "front", x: 0, y: 0, w: 100, caption: drop.caption, image: figmaPhoto(scope && `${scope} / Polaroids / ${drop.caption}`) }} />
      </Motion>
    );
  }
  if (drop.kind === "merge") {
    return (
      <Merge
        className="absolute"
        style={{ ...style, "--s-accent": drop.accent } as CSSProperties}
        base={<Ph ratio="4/5" label={drop.label} tone={index + 1} slot={scope && `${scope} / Rain / ${drop.label}`} />}
        overlay={<LoreShape item={{ kind: "scoop", depth: "front", x: 0, y: 0, w: 100 }} />}
      />
    );
  }
  return (
    <Motion effect="fall" spin={drop.spin} speed={drop.speed} rotate={drop.rotate} className="absolute" style={style}>
      <LoreShape item={{ kind: drop.fruit, depth: "front", x: 0, y: 0, w: 100 }} />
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
  /** Page key on the Figma Assets page ("home"); photos come from its Rain and Polaroids sections. */
  scope?: string;
}

export function Rain({ seed, labels, captions, rows = 4, children, className = "", scope }: RainProps) {
  const drops = scatter(seed, labels, captions, rows);
  return (
    <section className={`relative ${className}`} style={{ height: `${rows * 45 + 60}svh` }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
        {drops
          .filter((d) => !d.front)
          .map((d, i) => (
            <DropView key={i} placed={d} index={i} scope={scope} />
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
            <DropView key={i} placed={d} index={i} scope={scope} />
          ))}
      </div>
    </section>
  );
}
