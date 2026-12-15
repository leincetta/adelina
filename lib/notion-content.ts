import { unstable_cache } from "next/cache";
import { placeholderStories } from "./placeholder-data";
import type { Flavor, FlavorCategory, StoryChapter, StoryTheme } from "./types";

// The site's words, read from Notion.
//
//   Historias (stories)  only rows with Publish ticked, and never Kind = Page
//                        rows (the Homepage). Properties give the title, date,
//                        place and so on; the page body gives the people,
//                        chapters, what's inside and the flavor notes.
//   Recipes (flavors)    only rows with Website ticked and a Slug. Only their
//                        web properties are read here, never the page body:
//                        the formula on it is private. (The flavor's public
//                        story and photos come from scripts/notion-media.mjs.)
//
// Everything is cached for five minutes, so an edit in Notion shows up on the
// site within five minutes, without a deploy. Photos and videos still need
// `npm run notion:media`.
//
// When Notion can't be reached, the site shows no stories at all rather than
// any story that might not be approved, and the flavors fall back to the
// list in placeholder-data.

const KEY = process.env.NOTION_API_KEY;
const STORIES = process.env.NOTION_STORIES_DATA_SOURCE_ID ?? "3c325e57-2512-8056-8a51-000b6aa56c8d";
const RECIPES = process.env.NOTION_RECIPES_DATA_SOURCE_ID ?? "37225e57-2512-8099-a587-000be4ec316d";
const CACHE_SECONDS = 300;

/** A story as it is in Notion: flavors are links to Recipes pages, resolved in queries.ts. */
export interface NotionStory {
  _id: string;
  title: string;
  slug: string;
  date: string;
  dateLabel?: string;
  place?: string;
  dek: string;
  people: { name: string; role?: string }[];
  chapters: StoryChapter[];
  pullQuote?: string;
  punctum?: string;
  punctumEs?: string;
  inside: { name: string; detail?: string }[];
  /** Recipes page ids, in the order of the Flavors relation. */
  flavorIds: string[];
  /** "Flavor notes": the flavor's web name → what was different that time. */
  flavorNotes: Record<string, string>;
  tasteHeading?: string;
  tasteBody?: string;
  theme: StoryTheme;
}

export interface NotionFlavor extends Flavor {
  /** The Recipes page id, so stories can link to it. */
  notionId: string;
  order: number;
}

export interface NotionContent {
  stories: NotionStory[];
  flavors: NotionFlavor[];
}

const DEFAULT_THEME: StoryTheme = {
  background: "#f6f0e5",
  foreground: "#241b14",
  accent: "#ee422a",
  display: "mint",
  motif: "title",
};

// ---------------------------------------------------------------------------
// Notion API
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any -- Notion's block and property shapes */
type Json = any;

async function notion(endpoint: string, body?: object): Promise<Json> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.notion.com/v1/${endpoint}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Notion-Version": "2025-09-03", "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store", // cached as a whole by unstable_cache below
    });
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 1000 * Number(res.headers.get("retry-after") ?? 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Notion ${res.status} on ${endpoint}: ${await res.text()}`);
    return res.json();
  }
}

async function queryAll(dataSource: string, filter: object): Promise<Json[]> {
  const rows: Json[] = [];
  let cursor: string | undefined;
  do {
    const page = await notion(`data_sources/${dataSource}/query`, { filter, start_cursor: cursor });
    rows.push(...page.results);
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return rows;
}

async function children(id: string): Promise<Json[]> {
  const blocks: Json[] = [];
  let cursor: string | undefined;
  do {
    const page = await notion(`blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    blocks.push(...page.results);
    cursor = page.has_more ? page.next_cursor : undefined;
  } while (cursor);
  return blocks;
}

const plain = (rich: Json[] = []): string => rich.map((t) => t.plain_text).join("").trim();
const text = (prop: Json): string | undefined => plain(prop?.rich_text ?? prop?.title) || undefined;

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

/** Headings on a story page that aren't chapters. */
const SECTIONS: Record<string, "with" | "inside" | "notes" | "media"> = {
  with: "with",
  // Where the photos and videos go (scripts/notion-media.mjs reads them): no words from it.
  media: "media",
  photos: "media",
  fotos: "media",
  "what’s inside": "inside",
  "what's inside": "inside",
  "flavor notes": "notes",
};

/** "**Name** — detail" → { name, detail }. The bold run is the name; without one, the text before the dash. */
function nameAndDetail(rich: Json[]): { name: string; detail?: string } | null {
  const full = plain(rich);
  if (!full) return null;
  const bold = rich.filter((t) => t.annotations?.bold).map((t) => t.plain_text).join("").trim();
  let name: string;
  let rest: string;
  if (bold && full.startsWith(bold)) {
    name = bold;
    rest = full.slice(bold.length);
  } else {
    const dash = full.search(/\s[—–-]\s/);
    name = dash < 0 ? full : full.slice(0, dash);
    rest = dash < 0 ? "" : full.slice(dash);
  }
  const detail = rest.replace(/^\s*[—–:-]\s*/, "").trim();
  return { name: name.trim(), detail: detail || undefined };
}

/** The story's body: who was there, the chapters, what's inside and the flavor notes. */
async function storyBody(pageId: string) {
  const people: NotionStory["people"] = [];
  const inside: NotionStory["inside"] = [];
  const flavorNotes: Record<string, string> = {};
  const chapters: StoryChapter[] = [];
  let section: "with" | "inside" | "notes" | "media" | "chapter" | null = null;

  for (const b of await children(pageId)) {
    if (b.type === "heading_1" || b.type === "heading_2" || b.type === "heading_3") {
      const heading = plain(b[b.type].rich_text);
      const known = SECTIONS[heading.toLowerCase()];
      if (known) section = known;
      else {
        // "Label — Heading", or just a heading.
        const [label, ...rest] = heading.split(/\s[—–]\s/);
        chapters.push(rest.length ? { label: label.trim(), heading: rest.join(" — ").trim(), body: "" } : { heading, body: "" });
        section = "chapter";
      }
      continue;
    }
    if (b.type === "callout" || section === "media") continue; // notes to self, and the media section
    const rich = b[b.type]?.rich_text;
    if (!rich) continue;
    if (section === "chapter") {
      const t = plain(rich);
      const chapter = chapters[chapters.length - 1];
      if (t) chapter.body = chapter.body ? `${chapter.body}\n\n${t}` : t;
    } else if (section) {
      const item = nameAndDetail(rich);
      if (!item) continue;
      if (section === "with") people.push({ name: item.name, role: item.detail });
      else if (section === "inside") inside.push(item);
      else if (item.detail) flavorNotes[item.name.toLowerCase()] = item.detail;
    }
  }
  return { people, inside, flavorNotes, chapters: chapters.filter((c) => c.body) };
}

async function publishedStories(): Promise<NotionStory[]> {
  const rows = await queryAll(STORIES, {
    and: [
      { property: "Publish", checkbox: { equals: true } },
      // Kind = Page rows (the Homepage) hold words for site pages, not stories.
      // Most stories leave Kind empty, so leave Pages out rather than ask for Story.
      { property: "Kind", select: { does_not_equal: "Page" } },
    ],
  });
  const stories: NotionStory[] = [];
  for (const row of rows) {
    const p = row.properties;
    const slug = text(p.Slug);
    const date = p.Date?.date?.start?.slice(0, 10);
    const title = text(p.Name);
    if (!slug || !date || !title) {
      console.warn(`Notion: story "${title ?? row.id}" left out: it needs a Name, a Slug and a Date.`);
      continue;
    }
    const body = await storyBody(row.id);
    stories.push({
      _id: row.id,
      title,
      slug,
      date,
      dateLabel: text(p["Date label"]),
      place: text(p.Place),
      dek: text(p.Subtitle) ?? "",
      pullQuote: text(p["Pull quote"]),
      punctum: text(p.Punctum),
      punctumEs: text(p["Punctum (ES)"]),
      tasteHeading: text(p["Taste heading"]),
      tasteBody: text(p["Taste body"]),
      flavorIds: (p.Flavors?.relation ?? []).map((r: Json) => r.id),
      // Colors stay in code, by slug.
      theme: placeholderStories.find((s) => s.slug === slug)?.theme ?? DEFAULT_THEME,
      ...body,
    });
  }
  return stories.sort((a, b) => b.date.localeCompare(a.date));
}

// ---------------------------------------------------------------------------
// Flavors
// ---------------------------------------------------------------------------

async function websiteFlavors(): Promise<NotionFlavor[]> {
  const rows = await queryAll(RECIPES, { property: "Website", checkbox: { equals: true } });
  const flavors: NotionFlavor[] = [];
  for (const row of rows) {
    const p = row.properties;
    const slug = text(p.Slug);
    const name = text(p["Web name"]) ?? text(p.Name);
    if (!slug || !name) {
      console.warn(`Notion: flavor "${name ?? row.id}" left out: it needs a Slug.`);
      continue;
    }
    flavors.push({
      _id: row.id,
      notionId: row.id,
      name,
      slug,
      category: (p.Category?.select?.name?.toLowerCase() === "experimental" ? "experimental" : "classic") as FlavorCategory,
      shortDescription: text(p["Short description"]) ?? "",
      longDescription: text(p["Long description"]) ?? "",
      finishingTouch: text(p["Finishing touch"]) ?? "",
      isFeatured: Boolean(p.Featured?.checkbox),
      order: p.Order?.number ?? Number.MAX_SAFE_INTEGER,
    });
  }
  return flavors.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------

const load = unstable_cache(
  async (): Promise<NotionContent> => {
    const [stories, flavors] = await Promise.all([publishedStories(), websiteFlavors()]);
    return { stories, flavors };
  },
  ["notion-content"],
  { revalidate: CACHE_SECONDS, tags: ["notion"] }
);

/** Stories and flavors from Notion, or null when Notion isn't set up or can't be reached. */
export async function getNotionContent(): Promise<NotionContent | null> {
  if (!KEY) return null;
  try {
    return await load();
  } catch (error) {
    console.error("Notion: couldn't read the site's words.", error);
    return null;
  }
}
