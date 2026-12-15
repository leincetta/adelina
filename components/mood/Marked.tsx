import { Ph } from "@/components/mood/MoodBoard";
import type { Overlay } from "@/lib/figma-photos";
import { myHand } from "@/lib/hand-font";

/** The ink used for notes and marks drawn over photos: a brick red, like a pen on a print. */
export const PEN = "#b5372a";

/**
 * A mark drawn over a photo, until there's real handwriting there from Figma.
 * Positions and sizes are a share of the photo (0 to 100); text size is a
 * share of the photo's width, so a note keeps its place at any screen size.
 */
export type Mark = {
  x: number;
  y: number;
  /** Width of the shape or the text block. */
  w?: number;
  /** Height of the shape. */
  h?: number;
  text?: string;
  /** Text size, in % of the photo's width. */
  size?: number;
  shape?: keyof typeof SHAPES;
  rotate?: number;
  color?: string;
};

/** Hand-drawn shapes, in a 100×100 box that stretches to the mark's size. */
export const SHAPES = {
  circle: "M30 8 C62 2 96 18 95 50 C94 84 58 97 30 90 C6 83 2 52 8 32 C13 17 30 6 58 9",
  underline: "M2 55 C25 45 50 62 75 50 S96 48 98 52",
  double: "M2 38 C30 32 70 44 98 34 M6 70 C35 62 65 74 94 64",
  arrow: "M4 88 C22 45 52 20 92 18 M92 18 L76 8 M92 18 L80 34",
  "arrow-down": "M20 4 C10 35 30 65 70 92 M70 92 L54 90 M70 92 L72 76",
};

/** MyHand has plain letters only: accents, dots and long dashes come out as simple ones. */
export function handText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[·•]/g, "-")
    .replace(/[—–]/g, "-")
    .replace(/→/g, "->");
}

/** One hand-drawn shape, stretched to fill its box, with a pen-width line at any size. */
export function Scrawl({ shape, color = PEN, className = "", style }: { shape: keyof typeof SHAPES; color?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className={`overflow-visible ${className}`} style={style}>
      <path d={SHAPES[shape]} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * A photo with handwriting on it. Real notes from Figma ("hand" layers laid
 * on the photo) win; otherwise the stand-in marks, written in MyHand.
 */
export function Marked({
  ratio,
  label,
  src,
  tone,
  overlays,
  marks = [],
}: {
  ratio: string;
  label: string;
  src?: string;
  tone?: number;
  overlays?: Overlay[];
  marks?: Mark[];
}) {
  return (
    <div className="relative" style={{ containerType: "inline-size" }}>
      <Ph ratio={ratio} label={label} src={src} tone={tone} />
      {overlays?.length
        ? overlays.map((o, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- transparent ink, placed by share of the photo
            <img
              key={i}
              src={o.src}
              alt=""
              aria-hidden
              className="pointer-events-none absolute h-auto"
              style={{ left: `${o.x * 100}%`, top: `${o.y * 100}%`, width: `${o.width * 100}%`, aspectRatio: o.aspect }}
            />
          ))
        : marks.map((m, i) => (
            <div
              key={i}
              aria-hidden
              className="pointer-events-none absolute"
              style={{
                left: `${m.x}%`,
                top: `${m.y}%`,
                width: m.w ? `${m.w}%` : undefined,
                height: m.shape && m.h ? `${m.h}%` : undefined,
                rotate: m.rotate ? `${m.rotate}deg` : undefined,
                color: m.color ?? PEN,
              }}
            >
              {m.shape && <Scrawl shape={m.shape} color={m.color ?? PEN} className="absolute inset-0 h-full w-full" />}
              {m.text && (
                // Without a width, a note keeps its own lines and never wraps.
                <p className={`${myHand.className} leading-[1.2] ${m.w ? "whitespace-pre-line" : "whitespace-pre"}`} style={{ fontSize: `${m.size ?? 5}cqw` }}>
                  {handText(m.text)}
                </p>
              )}
            </div>
          ))}
    </div>
  );
}
