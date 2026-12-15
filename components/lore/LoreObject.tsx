import type { CSSProperties } from "react";

/**
 * The pieces of the Adelina lore: fruit, spoons, polaroids and scoops that
 * float around the site. Each one sits at a depth, and the depth sets how
 * fast it drifts while you scroll (see `.lore-*` in globals.css).
 */
export type LoreDepth = "back" | "mid" | "front";

export type LoreKind =
  | "lemon"
  | "lemon-slice"
  | "spoon"
  | "berries"
  | "maracuya"
  | "cherry"
  | "cheese"
  | "prosecco"
  | "wrapped-sandwich"
  | "polaroid"
  | "scoop";

export interface LoreItem {
  kind: LoreKind;
  depth: LoreDepth;
  /** Position and width as percentages of the collage box. */
  x: number;
  y: number;
  w: number;
  rotate?: number;
  /** Polaroid caption. */
  caption?: string;
  /** Photo for a polaroid or a scoop. Without one, the frame shows a block of the story's color. */
  image?: string;
  alt?: string;
}

export function LoreObject({ item }: { item: LoreItem }) {
  const style = {
    left: `${item.x}%`,
    top: `${item.y}%`,
    width: `${item.w}%`,
    rotate: `${item.rotate ?? 0}deg`,
  } as CSSProperties;

  return (
    <div className={`lore-float lore-${item.depth} absolute`} style={style} aria-hidden={!item.image}>
      <LoreShape item={item} />
    </div>
  );
}

export function LoreShape({ item }: { item: LoreItem }) {
  switch (item.kind) {
    case "polaroid":
      return (
        <figure className="bg-[#fffdf7] p-[6%] pb-[4%] shadow-[0_18px_40px_-18px_rgba(20,10,5,0.45)]">
          <Photo item={item} className="aspect-square" />
          <figcaption className="mt-[6%] truncate text-small text-[#241b14]">
            {item.caption}
          </figcaption>
        </figure>
      );
    case "scoop":
      return (
        <Photo
          item={item}
          className="aspect-[12/11] rounded-t-full rounded-b-[40%] shadow-[0_18px_40px_-20px_rgba(20,10,5,0.4)]"
        />
      );
    default:
      return <Fruit kind={item.kind} />;
  }
}

function Photo({ item, className }: { item: LoreItem; className: string }) {
  if (item.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- collage pieces are small, decorative crops
      <img src={item.image} alt={item.alt ?? ""} className={`w-full object-cover ${className}`} />
    );
  }
  return (
    <div
      className={`w-full ${className}`}
      style={{ background: "color-mix(in srgb, var(--s-accent, #ffd92e) 75%, #fffdf7)" }}
    />
  );
}

function Fruit({ kind }: { kind: LoreKind }) {
  switch (kind) {
    case "lemon":
      return (
        <svg viewBox="0 0 100 80" className="w-full overflow-visible drop-shadow-[0_14px_18px_rgba(20,10,5,0.25)]">
          <ellipse cx="48" cy="44" rx="44" ry="33" fill="#f2c230" />
          <ellipse cx="30" cy="32" rx="13" ry="7" fill="#fbe48a" opacity="0.7" />
          <ellipse cx="84" cy="10" rx="9" ry="17" fill="#4d6b2f" transform="rotate(-40 84 10)" />
        </svg>
      );
    case "lemon-slice":
      return (
        <svg viewBox="0 0 100 100" className="w-full drop-shadow-[0_14px_18px_rgba(20,10,5,0.2)]">
          <circle cx="50" cy="50" r="50" fill="#e9b620" />
          <circle cx="50" cy="50" r="45" fill="#fbf1c4" />
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d="M50 50 L50 10 A40 40 0 0 1 72 17 Z"
              fill="#f6d548"
              transform={`rotate(${i * 36 + 4} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="5" fill="#fbf1c4" />
        </svg>
      );
    case "spoon":
      return (
        <svg viewBox="0 0 30 100" className="w-full">
          <ellipse cx="15" cy="18" rx="15" ry="18" fill="#d8b48a" />
          <rect x="11" y="30" width="8" height="70" rx="4" fill="#d8b48a" />
        </svg>
      );
    case "berries":
      return (
        <svg viewBox="0 0 100 120" className="w-full">
          {[
            [45, 15], [20, 35], [45, 35], [70, 35], [10, 60], [35, 60],
            [60, 60], [80, 60], [20, 85], [45, 85], [70, 85], [45, 105],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="14" fill="#3b1a3f" />
              <circle cx={x - 4} cy={y - 4} r="4" fill="#9c3f8f" opacity="0.6" />
            </g>
          ))}
        </svg>
      );
    case "maracuya":
      return (
        <svg viewBox="0 0 100 100" className="w-full drop-shadow-[0_14px_18px_rgba(20,10,5,0.25)]">
          <circle cx="50" cy="50" r="50" fill="#5a2140" />
          <circle cx="50" cy="50" r="43" fill="#f0dfa8" />
          <circle cx="50" cy="50" r="37" fill="#f2b13a" />
          {[[33, 33], [52, 27], [68, 37], [38, 52], [58, 50], [72, 60], [33, 68], [50, 70], [62, 76], [44, 40]].map(
            ([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#2a1230" />
          )}
        </svg>
      );
    case "cherry":
      return (
        <svg viewBox="0 0 100 140" className="w-full overflow-visible drop-shadow-[0_12px_14px_rgba(20,10,5,0.25)]">
          <path d="M52 0 C 56 30, 50 50, 50 60" stroke="#4d6b2f" strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="95" r="45" fill="#8c1c2b" />
          <ellipse cx="34" cy="80" rx="12" ry="8" fill="#fff" opacity="0.35" />
        </svg>
      );
    case "cheese":
      return (
        <svg viewBox="0 0 100 70" className="w-full drop-shadow-[0_14px_18px_rgba(20,10,5,0.2)]">
          <path d="M0 70 L100 70 L100 30 L0 55 Z" fill="#f3d77a" />
          <circle cx="34" cy="62" r="5" fill="#d9b24a" />
          <circle cx="64" cy="54" r="6" fill="#d9b24a" />
          <circle cx="84" cy="62" r="4" fill="#d9b24a" />
        </svg>
      );
    case "prosecco":
      return (
        <svg viewBox="0 0 50 100" className="w-full">
          <path d="M0 0 L50 0 L40 55 L10 55 Z" fill="#f6e7a8" opacity="0.9" stroke="#fff" strokeOpacity="0.6" />
          <rect x="23" y="55" width="4" height="35" fill="#fff" opacity="0.75" />
          <rect x="10" y="90" width="30" height="4" rx="2" fill="#fff" opacity="0.75" />
        </svg>
      );
    case "wrapped-sandwich":
      return (
        <svg viewBox="0 0 100 62" className="w-full drop-shadow-[0_14px_18px_rgba(20,10,5,0.25)]">
          <rect x="1" y="1" width="98" height="60" rx="6" fill="#efe6d2" stroke="#cbbfa6" strokeWidth="1.5" />
          <rect x="35" y="1" width="30" height="60" fill="#c9c6bf" />
        </svg>
      );
    default:
      return null;
  }
}
