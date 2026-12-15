import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { LoreShape } from "@/components/lore/LoreObject";
import { Merge, Motion } from "@/components/mood/Motion";
import type { Board, Tile } from "@/lib/mood";
import { LIGHT_GELATO_PALETTE } from "@/lib/flavor-tone";

/**
 * A photo, or until there is one, a circle the color of a gelato (a different
 * one for each spot), labeled for screen readers with what should go there.
 */
export function Ph({
  ratio,
  label,
  src,
  video,
  tone = 0,
  round = false,
  focus,
}: {
  ratio: string;
  /** Cut the photo into a circle (the photo rains), filling it from the middle. */
  round?: boolean;
  /** Where the faces are (fractions from the top left): a crop keeps them in. */
  focus?: [number, number];
  label: string;
  src?: string;
  /** A short silent loop; src is its first frame, shown until it plays. */
  video?: string;
  tone?: number;
}) {
  if (!src && !video) {
    return (
      <div className="relative w-full" style={{ aspectRatio: round ? "1 / 1" : ratio }} role="img" aria-label={label}>
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="50" fill={LIGHT_GELATO_PALETTE[tone % LIGHT_GELATO_PALETTE.length]} />
        </svg>
      </div>
    );
  }
  // A crop (the circle, or a frame of another shape) slides the photo so the
  // faces sit as near the middle as the photo allows: faces come first.
  const position = focus ? cropPosition(ratio, round ? "1 / 1" : ratio, focus) : undefined;
  return (
    <div className={`relative w-full overflow-hidden ${round ? "rounded-full" : ""}`} style={{ aspectRatio: round ? "1 / 1" : ratio }}>
      {video ? (
        <video src={video} poster={src} aria-label={label} autoPlay loop muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: position }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- mood board photos are cropped by their frame
        <img src={src} alt={label} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: position }} />
      )}
    </div>
  );
}

/**
 * The object-position that puts `focus` (fractions of the photo) as near the
 * middle of a frame as the photo's edges allow. Ratios are "w/h" strings.
 */
function cropPosition(photo: string, frame: string, [fx, fy]: [number, number]): string {
  const [pw, ph] = photo.split("/").map(Number);
  const [fw, fh] = frame.split("/").map(Number);
  const r = pw / ph / (fw / fh); // > 1: the photo is wider than the frame
  // The share of the photo the frame shows, across and down.
  const sx = r > 1 ? 1 / r : 1;
  const sy = r > 1 ? 1 : r;
  const at = (f: number, shown: number) => (shown >= 1 ? 50 : Math.max(0, Math.min(100, ((f - shown / 2) / (1 - shown)) * 100)));
  return `${at(fx, sx)}% ${at(fy, sy)}%`;
}

function place(tile: Tile): CSSProperties {
  return {
    "--c": tile.c,
    "--r": String(tile.r),
    "--mt": tile.mt ?? "0px",
    "--cm": tile.cm ?? "1 / -1",
  } as CSSProperties;
}

const PLACE = "[grid-column:var(--cm)] md:[grid-column:var(--c)] md:[grid-row:var(--r)] md:[margin-top:var(--mt)]";

function TileView({ tile, index }: { tile: Tile; index: number }) {
  if (tile.type === "text") {
    const Heading = tile.as ?? "h2";
    const title: ReactNode = tile.href && !tile.cta ? <Link href={tile.href}>{tile.title}</Link> : tile.title;
    return (
      <div className={`relative z-20 ${PLACE} self-center py-6 md:py-0`} style={place(tile)}>
        {tile.kicker && <p className="text-small uppercase tracking-[0.02em] text-content-dim">{tile.kicker}</p>}
        <Heading className="mt-3 max-w-[14ch] text-balance text-display leading-[0.86]">{title}</Heading>
        {tile.body && <p className="mt-6 max-w-[34ch] text-body leading-snug">{tile.body}</p>}
        {tile.href && tile.cta && (
          <Link
            href={tile.href}
            className="mt-6 inline-block text-small uppercase tracking-[0.02em] underline underline-offset-4 hover:opacity-60"
          >
            {tile.cta} &rarr;
          </Link>
        )}
      </div>
    );
  }

  if (tile.type === "merge") {
    return (
      <Merge
        className={`z-10 ${PLACE}`}
        style={place(tile)}
        base={<Ph ratio={tile.ratio} label={tile.label} src={tile.src} tone={index} />}
        overlay={<LoreShape item={{ kind: "scoop", depth: "front", x: 0, y: 0, w: 100 }} />}
      />
    );
  }

  return (
    <Motion
      effect={tile.effect}
      speed={tile.speed}
      rotate={tile.rotate}
      className={`${tile.effect === "parallax" ? "z-10" : ""} ${PLACE}`}
      style={place(tile)}
    >
      <Ph ratio={tile.ratio} label={tile.label} src={tile.src} tone={index} />
    </Motion>
  );
}

/**
 * Renders a mood board: the grid of photos and text, with the board's fruit
 * and objects falling across it.
 */
export function MoodBoard({
  board,
  className = "",
}: {
  board: Board;
  className?: string;
}) {
  return (
    <section
      className={`relative px-5 sm:px-8 ${className}`}
      style={board.accent ? ({ "--s-accent": board.accent } as CSSProperties) : undefined}
    >
      <div className="relative grid grid-cols-6 items-start gap-x-4 gap-y-8 md:grid-cols-12 md:gap-x-6 md:gap-y-0">
        {board.tiles.map((tile, i) => (
          <TileView key={i} tile={tile} index={i} />
        ))}
      </div>

      <div aria-hidden className="pointer-events-none absolute inset-0 z-[15]">
        {board.things.map((thing, i) => (
          <Motion
            key={i}
            effect={thing.effect}
            spin={thing.spin}
            speed={thing.speed}
            rotate={thing.rotate}
            className="absolute"
            style={{ left: `${thing.left}%`, top: `${thing.top}%`, width: thing.size ?? `max(${thing.width}%, 3.5rem)` }}
          >
            {thing.src ? (
              // eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out from the Figma Assets page
              <img src={thing.src} alt="" className="w-full" />
            ) : (
              <LoreShape item={{ kind: thing.kind, depth: "front", x: 0, y: 0, w: 100 }} />
            )}
          </Motion>
        ))}
      </div>
    </section>
  );
}
