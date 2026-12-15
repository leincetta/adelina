/**
 * How heavy each cut-out looks: dark and solid things (the sandwich, a bar of
 * chocolate, a bowl of blackberries) weigh more than light, airy ones (a
 * lemon slice, a banana). Heavy ones sit low on their circle instead of
 * floating over it (Leandro, 2026-12-15). Writes lib/cutout-weight.json, by
 * src, from 0 to about 1. Run after a media sync:
 *   node scripts/cutout-weight.mjs
 */
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const root = process.cwd();
const read = (file) => JSON.parse(readFileSync(`${root}/${file}`, "utf8"));
const figma = read("lib/figma-photos.json");
const notion = read("lib/notion-media.json");
const list = [
  ...Object.values(figma.topics).flat(),
  ...Object.values(notion.stories).flat(),
  ...Object.values(notion.flavors).flatMap((f) => f.media ?? []),
].filter((a) => a.cutout);

const weights = {};
for (const { src, name, caption } of list) {
  if (src in weights) continue;
  const { data, info } = await sharp(`${root}/public${src}`).resize(64, 64, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let solid = 0;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    solid++;
    light += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  }
  // How much of its box it fills, times how dark it is; wider than tall weighs a little more.
  const fill = solid / (info.width * info.height);
  const dark = solid ? 1 - light / solid : 0;
  const weight = fill * dark * Math.sqrt(Math.max(1, info.width / info.height));
  weights[src] = +weight.toFixed(2);
  console.log(`${weight >= 0.38 ? "heavy" : "light"}  ${weight.toFixed(2)}  ${name ?? caption ?? ""} ${src}`);
}
writeFileSync(`${root}/lib/cutout-weight.json`, JSON.stringify(weights, null, 2) + "\n");
