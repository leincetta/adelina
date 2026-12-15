import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { Asset } from "@/lib/figma-photos";
import { siteConfig } from "@/lib/site-config";

/**
 * The share card: what shows up when a link to the site lands in iMessage,
 * WhatsApp, Instagram DMs, X or Slack. Every page gets its own, built the
 * same way: the page's own photo as a print on the cream table (or its own
 * fruit, while it has no photo yet), its title in KH Teka, and the logo.
 * Type stays ink black, like the site.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const CREAM = "#f6f0e5";
const INK = "#241b14";
const DIM = "#6b5f52";
const PAPER = "#fffdf8";

/**
 * Photos that must never leave this machine: they are gitignored, so a
 * deploy built from git never has them, and a local build must not bake them
 * into a share card either.
 */
const PRIVATE_MEDIA = ["/media/sala/"];

export interface CardInput {
  /** Small line above the title: a date and place, "Flavor · Classic", etc. */
  eyebrow?: string;
  title: string;
  /** One or two sentences under the title. */
  subtitle?: string;
  /** The page's own photo, a public path ("/media/…") or a URL. */
  photo?: string;
  /** Fruit cut-outs (transparent images), public paths. The first is the biggest. */
  fruit?: string[];
}

async function source(src: string): Promise<Buffer | null> {
  try {
    if (/^https?:\/\//.test(src)) {
      const res = await fetch(src);
      return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
    }
    if (PRIVATE_MEDIA.some((p) => src.startsWith(p))) return null;
    return await readFile(join(process.cwd(), "public", src.split("?")[0]));
  } catch {
    return null;
  }
}

/** A photo cropped to fill a frame, as a JPEG data URL (Satori can't read WebP). */
async function framed(src: string, width: number, height: number): Promise<string | null> {
  const buf = await source(src);
  if (!buf) return null;
  try {
    const out = await sharp(buf).rotate().flatten({ background: PAPER }).resize(width * 2, height * 2, { fit: "cover", position: "attention" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch {
    return null;
  }
}

/** A cut-out kept transparent, fit inside a box, with its real size. */
async function cutout(src: string, box: number): Promise<{ url: string; w: number; h: number } | null> {
  const buf = await source(src);
  if (!buf) return null;
  try {
    const { data, info } = await sharp(buf).resize(box * 2, box * 2, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
    return { url: `data:image/png;base64,${data.toString("base64")}`, w: info.width / 2, h: info.height / 2 };
  } catch {
    return null;
  }
}

let fontData: Promise<Buffer> | undefined;
let logoData: Promise<string> | undefined;

function font() {
  fontData ??= readFile(join(process.cwd(), "lib/og/KHTeka-Medium.ttf"));
  return fontData;
}

function logo() {
  logoData ??= readFile(join(process.cwd(), "public/brand/logo-ink.svg")).then(
    (svg) => `data:image/svg+xml;base64,${svg.toString("base64")}`
  );
  return logoData;
}

const TITLE_SIZES = [128, 112, 100, 88, 78, 70, 62, 56];
/** Height for the eyebrow, title and subtitle between the logo and the footer line. */
const ROOM = 360;
const SUB_SIZE = 28;
const SUB_LINE = SUB_SIZE * 1.3;

/** Rough line count for text set in KH Teka: wide enough to never underestimate. */
function lines(text: string, size: number, width: number, upper: boolean): number {
  const perChar = (upper ? 0.57 : 0.49) * size;
  const words = text.split(/\s+/);
  let count = 1;
  let line = 0;
  for (const word of words) {
    const w = (word.length + 1) * perChar;
    if (line + w > width && line > 0) {
      count += 1;
      line = w;
    } else line += w;
  }
  return count;
}

/**
 * The biggest title that still leaves room for the subtitle: short titles
 * shout, long story titles step down. When even the smallest is tight, the
 * subtitle gets shorter instead.
 */
function fit(title: string, subtitle: string | undefined, eyebrow: boolean, width: number) {
  const subWidth = Math.min(width, 560);
  const eyebrowH = eyebrow ? 42 : 0;
  for (const max of [subtitle?.length ?? 0, 110, 80, 0]) {
    const sub = clip(subtitle, Math.max(max, 1));
    const subH = sub && max ? lines(sub, SUB_SIZE, subWidth, false) * SUB_LINE + 26 : 0;
    for (const size of TITLE_SIZES) {
      const titleH = lines(title, size, width, true) * size * 0.94;
      if (eyebrowH + titleH + subH <= ROOM) return { size, subtitle: max ? sub : undefined };
    }
  }
  return { size: TITLE_SIZES.at(-1)!, subtitle: undefined };
}

function clip(text: string | undefined, max: number): string | undefined {
  if (!text) return undefined;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,.;:—-]+\S*$/, "")}…`;
}

/** Where the fruit sits when there's no photo: a loose pile on the right, a little tilted. */
const PILE = [
  { box: 330, right: 70, top: 150, rotate: -8 },
  { box: 210, right: 330, top: 330, rotate: 12 },
  { box: 170, right: 40, top: 30, rotate: 18 },
];

export async function shareCard(input: CardInput): Promise<ImageResponse> {
  const [teka, logoUrl] = await Promise.all([font(), logo()]);

  const photoW = 430;
  const photoH = 500;
  const photo = input.photo ? await framed(input.photo, photoW, photoH) : null;
  const fruitSrcs = (input.fruit ?? []).slice(0, photo ? 1 : PILE.length);
  const fruit = (
    await Promise.all(fruitSrcs.map((src, i) => cutout(src, photo ? 190 : PILE[i].box)))
  ).filter((f): f is NonNullable<typeof f> => Boolean(f));
  const hasMedia = Boolean(photo || fruit.length);

  const textWidth = hasMedia ? 610 : 980;
  const eyebrow = clip(input.eyebrow, hasMedia ? 46 : 80);
  const { size, subtitle } = fit(input.title, clip(input.subtitle, 150), Boolean(eyebrow), textWidth);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: CREAM, color: INK, fontFamily: "Teka" }}>
        {/* The media, on the right: a print on the table with a fruit on its corner, or the fruit alone. */}
        {photo && (
          <div
            style={{
              position: "absolute",
              right: 72,
              top: 52,
              display: "flex",
              padding: 14,
              background: PAPER,
              transform: "rotate(3deg)",
              boxShadow: "0 18px 40px rgba(36,27,20,0.22)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} width={photoW} height={photoH} style={{ objectFit: "cover" }} alt="" />
          </div>
        )}
        {photo && fruit[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fruit[0].url}
            width={fruit[0].w}
            height={fruit[0].h}
            style={{ position: "absolute", right: 392, bottom: 10, transform: "rotate(-10deg)" }}
            alt=""
          />
        )}
        {!photo &&
          fruit.map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={f.url}
              width={f.w}
              height={f.h}
              style={{ position: "absolute", right: PILE[i].right, top: PILE[i].top, transform: `rotate(${PILE[i].rotate}deg)` }}
              alt=""
            />
          ))}

        {/* The words, on the left. */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: textWidth + 72, padding: "56px 0 52px 72px", height: "100%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl} width={196} height={70} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            {eyebrow && (
              <div style={{ display: "flex", fontSize: 22, letterSpacing: 1.5, textTransform: "uppercase", color: DIM, marginBottom: 20 }}>
                {eyebrow}
              </div>
            )}
            <div
              style={{
                display: "flex",
                fontSize: size,
                lineHeight: 0.94,
                letterSpacing: -size * 0.035,
                textTransform: "uppercase",
                width: textWidth,
              }}
            >
              {input.title}
            </div>
            {subtitle && (
              <div style={{ display: "flex", marginTop: 26, fontSize: SUB_SIZE, lineHeight: 1.3, width: Math.min(textWidth, 560) }}>{subtitle}</div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: 20, letterSpacing: 1.5, textTransform: "uppercase", color: DIM }}>
            {siteConfig.domain} · {siteConfig.city}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [{ name: "Teka", data: teka, weight: 500, style: "normal" }],
    }
  );
}

/** The first photo of a list that can go on a card: a still, not a private one. */
export function firstPhoto(assets: Asset[]): string | undefined {
  const usable = assets.filter((a) => !a.cutout && !PRIVATE_MEDIA.some((p) => a.src.startsWith(p)));
  return (usable.find((a) => a.tags.includes("hero")) ?? usable[0])?.src;
}
