// Pulls the photos and videos of every published story from Notion into the
// website.
//
//   npm run notion:media
//
// Drop images and videos anywhere on a story's page in the Notion "Historias"
// database. Where you drop them is where they show:
//
//   above the first heading            the story's opening
//   under a chapter heading            that chapter
//   under "With", "What’s inside" or
//   "Flavor notes"                     anywhere in the story
//
// A caption under an image becomes its label on the site.
//
// The home page has its own row in Historias (Kind: Page; Slug home), with one
// heading per section of the page: media under a heading goes to that section,
// media above the first goes anywhere.
//
// Flavors: each flavor in "Recipes" with Website ticked is one page holding
// everything: the recipe, the photos and the story. Only three sections are
// public: what sits under "## Story" (the flavor's words: where it comes from),
// "## Making" (how it's made, step by step: each photo or video is one step,
// its caption, or else the paragraph right after it, is that step's line) and
// "## Assets" (its other photos and videos), each up to the next heading of the
// same or a higher level (for a toggle heading, what's inside it). Everything else on the page
// (the "## Recipe (1 kg)" section above them) stays private, and callouts are
// notes to self even inside the public sections.
//
// The recipe's formula (the first JSON formula or Ingredient/grams table on the
// recipe page, outside the public sections) is read only to work out the
// nutrition per 100 g and the Vegan / Lactose-free labels
// (scripts/nutrition.mjs). Only those totals are written; the formula itself
// never leaves Notion.
//
// Only stories with "Publish" ticked are pulled: once a file is in public/ it
// can be opened by anyone with its address, so an unpublished story's photos
// never get copied. Unticking Publish takes them out again on the next run.
//
// Needs NOTION_API_KEY in .env.local, and the Historias and Recipes databases
// shared with that connection (Notion: ••• → Connections). Videos need ffmpeg.
//
// What it writes:
//   public/media/<story>/*.jpg   photos as they are in Notion, resized
//   public/media/<story>/*.mp4   videos as short silent loops (max 15 s,
//                                1280 px wide or less), colors as they are,
//                                plus a .jpg still of the first frame
//   public/media/flavors/<flavor>/   the same, for each flavor
//   lib/notion-media.json        each story's media, in page order, with where
//                                it goes and where its faces are (faces.mjs);
//                                each flavor's media, story text and making steps
//
// Notion's own file links expire after an hour, which is why the files are
// copied rather than linked.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { findFaces } from "./faces.mjs";
import { GRADE } from "./image-styles.mjs";
import { formulaInTable, formulaInText, nutritionOf } from "./nutrition.mjs";

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const OUT = path.join(root, "public/media");
const MANIFEST = path.join(root, "lib/notion-media.json");
const STORIES = process.env.NOTION_STORIES_DATA_SOURCE_ID ?? "3c325e57-2512-8056-8a51-000b6aa56c8d";
const RECIPES = process.env.NOTION_RECIPES_DATA_SOURCE_ID ?? "37225e57-2512-8099-a587-000be4ec316d";
/** The flavor folder inside public/media; no story may use this slug. */
const FLAVOR_DIR = "flavors";
const KEY = process.env.NOTION_API_KEY;

/** Headings on a story page that aren't chapters: media under them goes anywhere in the story. */
/** Headings that only say where the photos and videos go. */
const MEDIA_HEADINGS = ["media", "photos", "fotos"];
const NOT_CHAPTERS = ["with", "what’s inside", "what's inside", "flavor notes", ...MEDIA_HEADINGS];
/** Videos are cut to this, so a page never loads a long film. */
const MAX_SECONDS = 15;
/** Bump when the video treatment changes, so every video is made again. */
const VIDEO = 3;


async function notion(endpoint, body) {
  const res = await fetch(`https://api.notion.com/v1/${endpoint}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, "Notion-Version": "2025-09-03", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1000 * Number(res.headers.get("retry-after") ?? 1)));
    return notion(endpoint, body);
  }
  if (!res.ok) {
    const detail = await res.text();
    if (res.status === 404 && endpoint.startsWith(`data_sources/${STORIES}`))
      throw new Error("Notion can't see the Historias database. Share it with the site's connection: open Historias in Notion, ••• → Connections.");
    if (res.status === 404 && endpoint.startsWith(`data_sources/${RECIPES}`))
      throw new Error("Notion can't see the Recipes database. Share it with the site's connection: open Recipes in Notion, ••• → Connections.");
    throw new Error(`Notion ${res.status} on ${endpoint}: ${detail}`);
  }
  return res.json();
}

const plain = (rich = []) => rich.map((t) => t.plain_text).join("").trim();

/** Every published story: its slug and page id. */
async function publishedStories() {
  const stories = [];
  let cursor;
  do {
    const page = await notion(`data_sources/${STORIES}/query`, {
      filter: { property: "Publish", checkbox: { equals: true } },
      start_cursor: cursor,
    });
    for (const row of page.results) {
      const slug = plain(row.properties.Slug?.rich_text);
      if (slug) stories.push({ slug, id: row.id, title: plain(row.properties.Name?.title), featured: featuredOf(row) });
      else console.warn(`  skipped "${plain(row.properties.Name?.title)}": it has no Slug`);
    }
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return stories;
}

/**
 * The row's "Featured photo" (a files property on Stories and Recipes): the one
 * photo shown first, as the cover in grids and first on the page. Media with
 * place "featured", or null when it's empty. A new upload has a new file path,
 * so the path is what tells whether it changed.
 */
function featuredOf(row) {
  const f = row.properties["Featured photo"]?.files?.[0];
  const url = f && (f.type === "file" ? f.file.url : f.external?.url);
  if (!url) return null;
  const key = new URL(url).pathname;
  const id = `featured-${createHash("sha1").update(key).digest("hex").slice(0, 12)}`;
  return { id, kind: "photo", url, caption: "", edited: key, place: "featured" };
}

/** Every flavor with Website ticked: its slug and page id. */
async function websiteFlavors() {
  const flavors = [];
  let cursor;
  do {
    const page = await notion(`data_sources/${RECIPES}/query`, {
      filter: { property: "Website", checkbox: { equals: true } },
      start_cursor: cursor,
    });
    for (const row of page.results) {
      const slug = plain(row.properties.Slug?.rich_text);
      if (slug) flavors.push({ slug, id: row.id, featured: featuredOf(row) });
      else console.warn(`  skipped flavor "${plain(row.properties.Name?.title)}": it has no Slug`);
    }
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return flavors;
}

const TEXT_BLOCKS = { paragraph: "p", heading_1: "h", heading_2: "h", heading_3: "h", quote: "quote", bulleted_list_item: "li", numbered_list_item: "li" };

const HEADINGS = { heading_1: 1, heading_2: 2, heading_3: 3, heading_4: 4 };
/**
 * A recipe page's public sections. The format (agreed with Leandro, Dec 15):
 * "## Recipe (1 kg)" (private), then "## Story" (the flavor's words) and
 * "## Assets" (its photos and videos).
 */
const STORY = "story";
const ASSETS = "assets";
const MAKING = "making";

const titleOf = (b) => (HEADINGS[b.type] ? plain(b[b.type].rich_text).trim().toLowerCase() : "");

/**
 * The blocks under one heading, up to the next heading of the same or a higher
 * level. A toggle heading holds its section inside it.
 */
function sectionAt(top, at) {
  const heading = top[at];
  if (heading[heading.type].is_toggleable) return { name: titleOf(heading), heading, blocks: [], inside: true };
  const level = HEADINGS[heading.type];
  const blocks = [];
  for (const b of top.slice(at + 1)) {
    if (HEADINGS[b.type] && HEADINGS[b.type] <= level) break;
    blocks.push(b);
  }
  return { name: titleOf(heading), heading, blocks, inside: false };
}

/**
 * Where a recipe page's public part is: its Story and Assets sections.
 * Everything else is private.
 */
function publicSections(top) {
  return [STORY, MAKING, ASSETS]
    .map((name) => top.findIndex((b) => titleOf(b) === name))
    .filter((i) => i >= 0)
    .map((i) => sectionAt(top, i));
}

/**
 * A flavor's public part: its story, paragraph by paragraph (from Story), and
 * its photos and videos (from Story and Assets). Callouts are
 * notes to self and never read. Nothing else on the page is read here.
 */
async function websiteOf(top) {
  const media = [];
  const text = [];
  // Making: one step per photo or video, in page order; its line is the caption, or the paragraph after it.
  const making = [];
  async function walk(blocks, mode) {
    for (const b of blocks) {
      if (b.type === "callout" || b.type === "child_page" || b.type === "child_database") continue;
      if (TEXT_BLOCKS[b.type]) {
        const t = plain(b[b.type].rich_text);
        // A "Media" heading only says where the photos go; it isn't part of the words.
        const mediaHeading = HEADINGS[b.type] && MEDIA_HEADINGS.includes(t.trim().toLowerCase());
        if (mode === "words" && t && !mediaHeading) text.push({ type: TEXT_BLOCKS[b.type], text: t });
        if (mode === "steps" && t && !HEADINGS[b.type] && making.length && !making.at(-1).text) making.at(-1).text = t;
      } else if (b.type === "image" || b.type === "video") {
        const m = b[b.type];
        const url = m.type === "file" ? m.file.url : m.external?.url;
        if (url && (m.type === "file" || /\.(jpe?g|png|webp|gif|heic|mp4|mov|m4v|webm)(\?|$)/i.test(url))) {
          const caption = plain(m.caption);
          media.push({ id: b.id, kind: b.type === "video" ? "video" : "photo", url, caption, edited: b.last_edited_time, place: mode === "steps" ? "making" : "any" });
          if (mode === "steps") making.push({ block: b.id, text: caption });
        }
      }
      if (b.has_children && b.type !== "child_page" && b.type !== "child_database") await walk(await children(b.id), mode);
    }
  }
  for (const section of publicSections(top))
    await walk(
      section.inside ? await children(section.heading.id) : section.blocks,
      section.name === MAKING ? "steps" : section.name === ASSETS ? "media" : "words",
    );
  return { media, text, making };
}

/**
 * The first formula on a recipe page, read from the page's own blocks, never
 * from its public sections (Story, Assets): a JSON block
 * with "ingredients", or an Ingredient/grams table.
 */
async function formulaOf(top) {
  const publicBlocks = new Set(publicSections(top).flatMap((s) => [s.heading.id, ...s.blocks.map((b) => b.id)]));
  for (const b of top) {
    if (publicBlocks.has(b.id) || b.type === "child_page" || b.type === "child_database") continue;
    if (b.type === "table") {
      const rows = (await children(b.id)).filter((r) => r.type === "table_row").map((r) => r.table_row.cells.map((c) => plain(c)));
      const lines = formulaInTable(rows);
      if (lines) return lines;
    } else if (b[b.type]?.rich_text) {
      const lines = formulaInText(plain(b[b.type].rich_text));
      if (lines) return lines;
    }
  }
  return null;
}

async function children(id) {
  const blocks = [];
  let cursor;
  do {
    const page = await notion(`blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    blocks.push(...page.results);
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return blocks;
}

/**
 * The images and videos on a story page, in order, each with where it goes:
 * "opening", a chapter number (0 for the first chapter), or "any".
 */
async function mediaOn(pageId) {
  const found = [];
  let place = "opening";
  let chapter = -1;
  async function walk(blocks) {
    for (const b of blocks) {
      if (b.type === "heading_1" || b.type === "heading_2") {
        const text = plain(b[b.type].rich_text).toLowerCase();
        place = NOT_CHAPTERS.includes(text) ? "any" : ++chapter;
      } else if (b.type === "image" || b.type === "video") {
        const m = b[b.type];
        const url = m.type === "file" ? m.file.url : m.external?.url;
        // A YouTube or Vimeo link isn't a file we can copy; skip it.
        if (url && (m.type === "file" || /\.(jpe?g|png|webp|gif|heic|mp4|mov|m4v|webm)(\?|$)/i.test(url)))
          found.push({ id: b.id, kind: b.type === "video" ? "video" : "photo", url, caption: plain(m.caption), edited: b.last_edited_time, place });
        else console.warn(`  skipped a ${b.type} that links to a site rather than a file: ${url}`);
      } else if (b.has_children && b.type !== "child_page" && b.type !== "child_database") {
        // Toggles and columns: the media inside them counts, where they sit.
        await walk(await children(b.id));
      }
    }
  }
  await walk(await children(pageId));
  return found;
}

async function download(url, to) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed (${res.status})`);
  await writeFile(to, Buffer.from(await res.arrayBuffer()));
}

/** iPhone photos (HEIC) can't be read by sharp; macOS converts them to JPEG first. */
async function readable(from) {
  // sharp reads a HEIC's header but can't decode the picture, so ask by format.
  const format = await sharp(from).metadata().then((m) => m.format, () => undefined);
  if (format && format !== "heif") return from;
  const jpeg = `${from}.jpg`;
  await run("sips", ["-s", "format", "jpeg", from, "--out", jpeg]);
  return jpeg;
}

/** True for a cut-out: an image with real see-through areas (a transparent PNG), not just an alpha channel. */
async function isCutout(file) {
  const { hasAlpha } = await sharp(file).metadata().catch(() => ({ hasAlpha: false }));
  return Boolean(hasAlpha) && (await sharp(file).stats()).channels[3]?.min < 200;
}

/**
 * A photo: turned upright and at most 2000 px, its colors as they are. A
 * cut-out keeps its transparency, trimmed to the object (so its size is the
 * object's, for drawing it to scale) and saved as .webp instead of `to`.
 */
export async function makePhoto(from, to) {
  const source = await readable(from);
  if (await isCutout(source)) {
    const out = await sharp(source).rotate().trim({ threshold: 1 })
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(to.replace(/\.jpg$/, ".webp"));
    if (source !== from) await rm(source);
    return { w: out.width, h: out.height, cutout: true };
  }
  const resized = await sharp(source).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).toBuffer();
  if (source !== from) await rm(source);
  const out = await sharp(resized).jpeg({ quality: 85, mozjpeg: true }).toFile(to);
  return { w: out.width, h: out.height };
}

/** A video: a silent loop of up to 15 s, at most 1280 px wide, colors as they are, with a still of its first frame. */
export async function makeVideo(from, to, still) {
  await run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", from, "-t", String(MAX_SECONDS), "-an",
    "-vf", "scale='min(1280,iw)':-2,fps=30",
    "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", to,
  ]);
  const frame = `${to}.frame.png`;
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", to, "-frames:v", "1", frame]);
  const out = await sharp(frame).jpeg({ quality: 80, mozjpeg: true }).toFile(still);
  await rm(frame);
  return { w: out.width, h: out.height };
}

/** Copies a page's media into `dir` (served at `base`), making only what changed; removes what was taken off. */
async function copy(label, dir, base, media) {
  await mkdir(dir, { recursive: true });
  const kept = [];
  for (const m of media) {
    const name = m.id.replaceAll("-", "").slice(-12);
    const file = `${name}.${m.kind === "video" ? "mp4" : "jpg"}`;
    const before = known.get(m.id);
    const fresh =
      before && before.edited === m.edited && previous.grade === GRADE && (m.kind === "photo" || previous.video === VIDEO) && existsSync(path.join(dir, path.basename(before.src)));
    let size = before && { w: before.w, h: before.h, cutout: before.cutout };
    if (!fresh) {
      const raw = path.join(tmp, name);
      try {
        await download(m.url, raw);
        size = m.kind === "video" ? await makeVideo(raw, path.join(dir, file), path.join(dir, `${name}.jpg`)) : await makePhoto(raw, path.join(dir, file));
        console.log(`  ${label}: ${size.cutout ? "cut-out" : m.kind} ${size.cutout ? file.replace(/\.jpg$/, ".webp") : file}${m.caption ? ` “${m.caption}”` : ""}`);
      } catch (error) {
        console.warn(`  ${label}: couldn't make ${m.kind} ${m.id}: ${error.message}`);
        continue;
      } finally {
        await rm(raw, { force: true });
      }
    }
    kept.push({
      block: m.id,
      edited: m.edited,
      kind: m.kind,
      // A video's src is its still; the video itself is in `video`.
      src: `${base}/${name}.${size.cutout ? "webp" : "jpg"}`,
      // A cut-out (transparent PNG) falls with the fruit instead of sitting in a circle.
      ...(size.cutout ? { cutout: true } : {}),
      ...(m.kind === "video" ? { video: `${base}/${file}` } : {}),
      w: size.w,
      h: size.h,
      caption: m.caption || undefined,
      place: m.place,
    });
  }
  // Files of media that was taken off the page.
  const keep = new Set(kept.flatMap((m) => [path.basename(m.src), m.video && path.basename(m.video)].filter(Boolean)));
  for (const f of await readdir(dir)) if (!keep.has(f)) await rm(path.join(dir, f));
  console.log(`${label}: ${kept.filter((m) => m.kind === "photo").length} photos, ${kept.filter((m) => m.kind === "video").length} videos`);
  return kept;
}

let previous, known, tmp;

async function main() {
  if (!KEY) throw new Error("NOTION_API_KEY is missing from .env.local.");
  previous = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, "utf8")) : { stories: {} };
  known = new Map(
    [...Object.values(previous.stories).flat(), ...Object.values(previous.flavors ?? {}).flatMap((f) => f.media)].map((m) => [m.block, m]),
  );
  tmp = path.join(tmpdir(), "adelina-notion-media");
  await mkdir(tmp, { recursive: true });

  const manifest = { grade: GRADE, video: VIDEO, stories: {} };
  const stories = await publishedStories();
  console.log(`${stories.length} published ${stories.length === 1 ? "story" : "stories"}`);

  for (const story of stories) {
    if (story.slug === FLAVOR_DIR) {
      console.warn(`  skipped story "${story.title}": its Slug "${FLAVOR_DIR}" is kept for the flavors`);
      continue;
    }
    const media = [...(story.featured ? [story.featured] : []), ...(await mediaOn(story.id))];
    manifest.stories[story.slug] = await copy(story.slug, path.join(OUT, story.slug), `/media/${story.slug}`, media);
  }

  manifest.flavors = {};
  const flavors = await websiteFlavors();
  console.log(`${flavors.length} flavors on the website`);
  for (const flavor of flavors) {
    const top = await children(flavor.id);
    const { media, text, making } = await websiteOf(top);
    const dir = path.join(OUT, FLAVOR_DIR, flavor.slug);
    const all = [...(flavor.featured ? [flavor.featured] : []), ...media];
    const copied = await copy(flavor.slug, dir, `/media/${FLAVOR_DIR}/${flavor.slug}`, all);
    // Each making step points at its photo by block; a step whose photo didn't copy is left out.
    const steps = making.filter((step) => copied.some((m) => m.block === step.block)).map((step) => ({ block: step.block, text: step.text ?? "" }));
    manifest.flavors[flavor.slug] = { media: copied, text, ...(steps.length ? { making: steps } : {}) };
    const formula = await formulaOf(top);
    const nutrition = formula ? nutritionOf(formula) : null;
    if (!formula) console.warn(`  ${flavor.slug}: no formula on the recipe page, so no nutrition`);
    else if (nutrition.unknown) console.warn(`  ${flavor.slug}: no nutrition: add ${nutrition.unknown.join(", ")} to scripts/nutrition.mjs`);
    else manifest.flavors[flavor.slug].nutrition = nutrition;
  }
  if (existsSync(path.join(OUT, FLAVOR_DIR)))
    for (const d of await readdir(path.join(OUT, FLAVOR_DIR)))
      if (!manifest.flavors[d]) await rm(path.join(OUT, FLAVOR_DIR, d), { recursive: true, force: true });

  // Stories that were unpublished (or renamed) since the last run: their files go.
  if (existsSync(OUT))
    for (const d of await readdir(OUT))
      if (d !== FLAVOR_DIR && !manifest.stories[d]) {
        await rm(path.join(OUT, d), { recursive: true, force: true });
        console.log(`${d}: removed (not published)`);
      }

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  // Where the faces are, so circles crop around people, never through them.
  await findFaces();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
