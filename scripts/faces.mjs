// Where the faces are in every photo the Notion sync copied, so a photo cut
// into a circle (the rains) is cut around the people in it, never through
// their faces.
//
//   node scripts/faces.mjs
//
// It reads lib/notion-media.json, asks scripts/faces.swift (Apple's Vision,
// macOS only) where the faces are in each photo, and writes each photo's
// `focus` back: the point a crop should center on, as fractions of the photo
// from the top left. The faces come first; a photo with no face centers on
// the people in it (near their heads); a photo with neither keeps the middle.
// scripts/notion-media.mjs runs this after every sync. Off a Mac it leaves the
// manifest as it is.
import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const MANIFEST = path.join(root, "lib/notion-media.json");

const round = (n) => Math.round(n * 1000) / 1000;

/** The point to center a crop on: the faces that matter, else the people's heads. */
function focusOf({ faces, people }) {
  // Faces much smaller than the biggest one are in the background: leave them out.
  const area = (b) => b[2] * b[3];
  const big = faces.length ? Math.max(...faces.map(area)) : 0;
  const near = faces.filter((b) => area(b) >= big * 0.2);
  if (near.length) {
    const x0 = Math.min(...near.map((b) => b[0]));
    const y0 = Math.min(...near.map((b) => b[1]));
    const x1 = Math.max(...near.map((b) => b[0] + b[2]));
    const y1 = Math.max(...near.map((b) => b[1] + b[3]));
    return [round((x0 + x1) / 2), round((y0 + y1) / 2)];
  }
  if (people.length) {
    // The biggest person, about where their head is.
    const p = people.reduce((a, b) => (area(b) > area(a) ? b : a));
    return [round(p[0] + p[2] / 2), round(p[1] + Math.min(p[3], p[2] * 1.4) * 0.15)];
  }
  return undefined;
}

export async function findFaces() {
  if (process.platform !== "darwin") {
    console.log("faces: skipped (needs macOS); crops stay centered");
    return;
  }
  const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));
  const items = [
    ...Object.values(manifest.stories ?? {}).flat(),
    ...Object.values(manifest.flavors ?? {}).flatMap((f) => f.media ?? []),
  ].filter((m) => m?.src?.startsWith("/media/"));
  if (!items.length) return;

  const files = items.map((m) => path.join(root, "public", m.src));
  const { stdout } = await run("swift", [path.join(import.meta.dirname, "faces.swift"), ...files], { maxBuffer: 1 << 24 });
  const found = new Map(stdout.trim().split("\n").filter(Boolean).map((line) => {
    const r = JSON.parse(line);
    return [r.file, r];
  }));

  let withFaces = 0;
  items.forEach((m, i) => {
    const r = found.get(files[i]);
    const focus = r && focusOf(r);
    if (focus) {
      m.focus = focus;
      if (r.faces.length) withFaces++;
    } else delete m.focus;
  });
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`faces: ${withFaces} of ${items.length} photos have faces to keep in the crop`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  findFaces().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
