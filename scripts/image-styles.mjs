// How images are made to look like Adelina when they come in from Figma
// (used by scripts/figma-sync.mjs). Kept apart so they can be tried on a
// single file:
//
//   node scripts/image-styles.mjs ink handwriting.jpg out.webp [red|blue|brown]
import sharp from "sharp";

/**
 * Photos go up as they are: no color grade or filter, only resized. Bump this
 * when that treatment changes, so the syncs make every photo again.
 */
export const GRADE = 3;

/** Ink colors for handwriting, from the layer name in Figma ("sala · recipe · red"). Brown is the default. */
export const INKS = { brown: [58, 38, 28], red: [196, 48, 36], blue: [36, 66, 168] };

/**
 * Handwriting: a phone photo of a note on paper becomes clean ink on a
 * transparent background, in one ink color. The paper's uneven light (a
 * shadow, a corner darker than the rest) is taken out first, so only the
 * strokes are left. Returns a sharp pipeline (RGBA), trimmed to the writing.
 */
export async function ink(image, color = "brown", { trim = true } = {}) {
  const [r, g, b] = INKS[color] ?? INKS.brown;
  const gray = image.rotate().greyscale().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true });
  const { data: px, info } = await gray.clone().raw().toBuffer({ resolveWithObject: true });
  // The paper alone: the brightest pixel in each small block (strokes are thin,
  // so that is paper), smoothed, then stretched back to full size.
  const B = 24;
  const bw = Math.ceil(info.width / B);
  const bh = Math.ceil(info.height / B);
  const blocks = Buffer.alloc(bw * bh);
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const k = Math.floor(y / B) * bw + Math.floor(x / B);
      const v = px[(y * info.width + x) * info.channels];
      if (v > blocks[k]) blocks[k] = v;
    }
  }
  const { data: paper, info: paperInfo } = await sharp(blocks, { raw: { width: bw, height: bh, channels: 1 } })
    .median(3)
    .blur(1)
    .resize(info.width, info.height, { kernel: "cubic", fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    // How much darker than the paper around it (0 = paper, 1 = black).
    const dark = 1 - px[i * info.channels] / Math.max(1, paper[i * paperInfo.channels]);
    // Faint paper texture goes; real strokes come in fully, with soft edges.
    const a = Math.max(0, Math.min(1, (dark - 0.14) / 0.3));
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = Math.round(Math.pow(a, 0.8) * 255);
  }
  const clean = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  // Notes laid over a photo keep their frame, so they land where they were placed in Figma.
  return trim ? sharp(clean).trim({ threshold: 1 }) : sharp(clean);
}

// Try one file from the command line.
if (import.meta.url === `file://${process.argv[1]}`) {
  const [what, from, to, color] = process.argv.slice(2);
  if (what === "ink") await (await ink(sharp(from), color)).webp({ quality: 90, alphaQuality: 95 }).toFile(to);
  else console.error("Usage: node scripts/image-styles.mjs ink <in> <out> [red|blue|brown]");
}
