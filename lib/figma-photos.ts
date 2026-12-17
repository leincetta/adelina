import data from "./figma-photos.json";
import notionMedia from "./notion-media.json";
import cutoutWeight from "./cutout-weight.json";

/**
 * Images from the "Assets" page of the Adelina brand file in Figma, one list
 * per topic (Figma section): each story by slug, plus "vibe", "me",
 * "kitchen" and "pints". Pulled in by `npm run figma:sync`, in the order they
 * sit in the section (top left first).
 */
export interface Asset {
  src: string;
  /** Where to center a crop, as fractions from the top left: the faces in it (scripts/faces.mjs). */
  focus?: [number, number];
  w: number;
  h: number;
  /** A transparent PNG: it floats and falls instead of sitting in a frame. */
  cutout: boolean;
  /** The layer name in Figma. */
  name: string;
  /** "hero", "wide" or "tall", from the layer name. */
  tags: string[];
  /** A cut-out's shape as circles [x, y, r]: x and r as a share of the width, y of the height. */
  shape?: number[][];
  /** Real-world size, longest side in cm, from the Figma name ("· 7cm"). */
  cm?: number;
  /** Handwriting laid over this photo in Figma ("hand" layers on top of it). */
  overlays?: Overlay[];
  /** A short silent loop to play in place of the photo; src is then its first frame. From Notion. */
  video?: string;
  /** The caption under it in Notion: its label on the site. */
  caption?: string;
}

/** A handwritten note on a photo: ink on transparent, placed as a share (0 to 1) of the photo's width and height. */
export interface Overlay {
  src: string;
  x: number;
  y: number;
  width: number;
  /** The note's width over its height. */
  aspect: number;
}

/** A handwritten note from the Figma "Handwriting" section: clean ink on transparent, for one slot on a story page. */
export interface Note {
  src: string;
  w: number;
  h: number;
  /** Where it goes on the page: "recipe", "aside", "note". */
  slot: string;
  ink?: string;
}

/**
 * Media Leandro took off the site (2026-12-15): kept in Notion and Figma, never
 * shown here. By file, so a new sync can't bring them back.
 */
const HIDDEN = new Set([
  "/media/adelina-sandwich/e0f03239b39d.webp", // the paper bag in a hand
  "/photos/1e252f63f1805e47593f4b0bb927d9a7e80fca70.webp", // matcha powder and its spoon
]);

const TOPICS = Object.fromEntries(
  Object.entries((data as { topics: Record<string, Asset[]> }).topics).map(([t, list]) => [t, list.filter((a) => !HIDDEN.has(a.src))]),
);
const HANDWRITING = ((data as { handwriting?: Record<string, Note[]> }).handwriting ?? {}) as Record<string, Note[]>;

/** A story's handwritten notes, by slot. */
export function handwritingOf(story: string): Record<string, Note> {
  return Object.fromEntries((HANDWRITING[story] ?? []).map((n) => [n.slot, n]));
}

/**
 * The photos of these topics. A story with photos and videos on its Notion
 * page (lib/notion-media.json, from `npm run notion:media`) uses those; one
 * without still uses its Figma section.
 */
export function photosOf(...topics: string[]): Asset[] {
  return topics.flatMap((t) => (NOTION[t]?.length ? featuredFirst(NOTION[t].filter((m) => !m.cutout)).map(notionAsset) : (TOPICS[t] ?? []).filter((a) => !a.cutout)));
}

/** The Featured photo (the cover chosen in Notion) ahead of the rest, the rest in page order. */
function featuredFirst(list: NotionMedia[]): NotionMedia[] {
  return [...list.filter((m) => m.place === "featured"), ...list.filter((m) => m.place !== "featured")];
}

interface NotionMedia {
  src: string;
  video?: string;
  w: number;
  h: number;
  caption?: string;
  /** "opening", a chapter number (0 is the first), or "any". */
  /** "featured": the page's Featured photo, its cover, always shown first. "making": a step of how a flavor is made. */
  place: "featured" | "opening" | "any" | "making" | number;
  /** The Notion block it came from. */
  block?: string;
  focus?: number[];
  /** A transparent PNG: it falls with the fruit. Its caption gives its real size ("· 8cm") and "still". */
  cutout?: boolean;
}

const MANIFEST = notionMedia as {
  stories: Record<string, NotionMedia[]>;
  flavors?: Record<string, { media: NotionMedia[]; text: FlavorText[]; nutrition?: FlavorNutrition; making?: { block: string; text: string }[] }>;
};
const NOTION = Object.fromEntries(
  Object.entries(MANIFEST.stories).map(([slug, list]) => [slug, list.filter((m) => !HIDDEN.has(m.src))]),
) as typeof MANIFEST.stories;

/** A block of a flavor's story, from its "Website" sub-page in Notion. */
export interface FlavorText {
  type: "p" | "h" | "quote" | "li";
  text: string;
}

/** A flavor's photos and videos, from its "Website" sub-page in Notion, in page order. */
export function flavorMedia(slug: string): Asset[] {
  return featuredFirst((MANIFEST.flavors?.[slug]?.media ?? []).filter((m) => !m.cutout && m.place !== "making")).map(notionAsset);
}

/** One step of how a flavor is made: its photo or video, and its line. */
export interface MakingStep {
  photo: Asset;
  text: string;
}

/** How a flavor is made, step by step, from the "## Making" section of its recipe page in Notion, in page order. */
export function flavorMaking(slug: string): MakingStep[] {
  const flavor = MANIFEST.flavors?.[slug];
  return (flavor?.making ?? []).flatMap((step) => {
    const m = flavor?.media.find((x) => x.block === step.block);
    return m ? [{ photo: notionAsset(m), text: step.text }] : [];
  });
}

/** A flavor's own cut-out (a transparent PNG in its recipe's Website section), shown on its gelato-colored circle. */
export function flavorCutout(slug: string): Asset | undefined {
  const m = (MANIFEST.flavors?.[slug]?.media ?? []).find((m) => m.cutout);
  return m && notionAsset(m);
}

/** A flavor's nutrition per 100 g and diet labels, worked out from its recipe by scripts/nutrition.mjs. */
export interface FlavorNutrition {
  per100: { kcal: number; fat: number; sat: number; carbs: number; sugars: number; protein: number; fiber: number; sodium: number };
  contains: string[];
  labels: string[];
}

/** A flavor's nutrition, or undefined when its recipe has no formula yet. */
export function flavorNutrition(slug: string): FlavorNutrition | undefined {
  return MANIFEST.flavors?.[slug]?.nutrition;
}

/** A flavor's story, from its "Website" sub-page in Notion: empty until it's written. */
export function flavorStory(slug: string): FlavorText[] {
  return MANIFEST.flavors?.[slug]?.text ?? [];
}

function notionAsset(m: NotionMedia): Asset {
  return {
    src: m.src,
    w: m.w,
    h: m.h,
    cutout: Boolean(m.cutout),
    name: m.caption ?? "",
    // The Featured photo is the "hero": a Picker hands it out first.
    tags: [...(m.caption?.toLowerCase().match(/\b(still|many)\b/g) ?? []), ...(m.place === "featured" ? ["hero"] : [])],
    ...(m.caption?.match(/(\d+(?:\.\d+)?)\s*cm\b/i) ? { cm: Number(m.caption.match(/(\d+(?:\.\d+)?)\s*cm\b/i)![1]) } : {}),
    video: m.video,
    caption: m.caption,
    focus: m.focus?.length === 2 ? [m.focus[0], m.focus[1]] : undefined,
  };
}

/**
 * A site page's photos (Homepage: a "Page" row in Notion's Historias)
 * dealt out to its sections, each photo to one section only. Media under the
 * page's n-th heading goes to its n-th section; the rest is dealt in turn.
 * With nothing in Notion, `fallback` is dealt instead. Media under a
 * `reserved` heading is left out, for a part of the page that shows it its own
 * way (see pageMediaAt).
 */
export function dealPageMedia(page: string, sections: number, fallback: Asset[], reserved: number[] = []): Asset[][] {
  const list = (NOTION[page] ?? []).filter((m) => !m.cutout && !reserved.includes(m.place as number));
  const hands = Array.from({ length: sections }, (_, i) => list.filter((m) => m.place === i).map(notionAsset));
  const rest = list.length ? list.filter((m) => typeof m.place !== "number" || m.place >= sections).map(notionAsset) : fallback;
  rest.forEach((asset, i) => hands[i % sections].push(asset));
  return hands;
}

/**
 * Deals items out to parts in proportion to their weights (say, how many
 * screens each part lasts), so a part twice as long gets twice as many. Turns
 * alternate as evenly as they can, so neighbours in the list land in
 * different parts.
 */
export function dealByWeight<T>(items: T[], weights: number[]): T[][] {
  const hands: T[][] = weights.map(() => []);
  const total = weights.reduce((a, b) => a + b, 0);
  if (!total) return hands;
  const credit = weights.map(() => 0);
  for (const item of items) {
    weights.forEach((w, j) => (credit[j] += w));
    const pick = credit.indexOf(Math.max(...credit));
    credit[pick] -= total;
    hands[pick].push(item);
  }
  return hands;
}

/** A page's media under its n-th heading in Notion, in page order. */
export function pageMediaAt(page: string, heading: number): Asset[] {
  return (NOTION[page] ?? []).filter((m) => !m.cutout && m.place === heading).map(notionAsset);
}

/**
 * A story's photos dealt out to the parts of its page, each photo to one part
 * only, so nothing shows twice. Media dropped above the first heading in
 * Notion goes to the opening, media under a chapter's heading to that
 * chapter, and the rest ("anywhere", or a story still on Figma photos) is
 * dealt in turn to every part, opening first.
 *
 * `parts` lists the page's rains in order: "opening", a chapter number, or
 * any other name (the punctum, the pull quote) for a rain that only gets
 * dealt ones. `keep` photos (stills, not videos) are set aside first, for the
 * flavor cards.
 */
export function dealStoryMedia(story: string, parts: (string | number)[], keep = 0): { hands: Asset[][]; kept: Asset[] } {
  // Cut-outs fall with the fruit (storyCutouts), they aren't photos.
  const list = featuredFirst((NOTION[story] ?? []).filter((m) => !m.cutout));
  // The Featured photo opens the page, ahead of the opening's own.
  const own = (part: string | number) =>
    list.filter((m) => m.place === part || (part === "opening" && m.place === "featured")).map(notionAsset);
  // Media placed nowhere, or under a chapter the page doesn't have, is dealt to every part.
  const placed = (m: NotionMedia) => m.place === "featured" || m.place === "opening" || parts.includes(m.place);
  const rest = list.length ? list.filter((m) => !placed(m)).map(notionAsset) : photosOf(story);
  const kept = rest.filter((a) => !a.video).slice(-keep || rest.length);
  const dealt = keep ? rest.filter((a) => !kept.includes(a)) : rest;
  const hands = parts.map((part) => (part === "opening" || typeof part === "number" ? own(part) : []));
  dealt.forEach((asset, i) => hands[i % hands.length].push(asset));
  return { hands, kept: keep ? kept : [] };
}

/**
 * The images of a "many" group: every cut-out tagged "many" that shares the
 * first word of its name ("Pistachio · many", "Pistachio open · many").
 */
export function groupOf(cut: Asset, cutouts: Asset[]): Asset[] {
  const word = (a: Asset) => a.name.trim().split(/\s+/)[0].toLowerCase();
  return cutouts.filter((a) => a.tags.includes("many") && word(a) === word(cut));
}

/**
 * One centimeter of a real object on screen. Every falling cut-out is drawn
 * with it and never resized on its own, so they keep their real proportions to
 * each other at any screen size: a blackberry is never bigger than a lemon, a
 * lemon never bigger than a cup of gelato, a banana never smaller than either.
 * CM_VW is the same in vw, for laying things out.
 */
export const CM_VW = 1.4;
export const CM = `clamp(0.7rem, ${CM_VW}vw, 1.4rem)`;

/** How wide (vw) a cut-out with a real size is drawn; undefined if it has none. */
export function cutoutVw(a: Asset | undefined): number | undefined {
  if (!a?.cm) return undefined;
  return a.cm * (a.w / Math.max(a.w, a.h)) * CM_VW;
}

/** CSS width of a cut-out drawn to scale, from its real size; undefined if it has none. */
export function cutoutWidth(a: Asset | undefined): string | undefined {
  if (!a?.cm) return undefined;
  const across = a.w / Math.max(a.w, a.h); // the cm is the longest side; width may be the shorter one
  return `calc(${CM} * ${+(a.cm * across).toFixed(2)})`;
}

/**
 * Deals cut-outs like cards: every one comes out once before any comes out
 * again, so the same fruit doesn't show up twice close together. A "many"
 * group (all the pistachios) is one card. Make one per page and share it.
 */
export class Deck {
  private cards: Asset[][];
  private used = new Set<number>();
  private next = 0;

  constructor(cutouts: Asset[]) {
    const word = (a: Asset) => a.name.trim().split(/\s+/)[0].toLowerCase();
    const groups = new Map<string, Asset[]>();
    // Only cut-outs with a real size fall: one without would break the scale
    // (the Figma sync warns about them until they're named "… · 10cm").
    for (const a of cutouts.filter((c) => c.cm)) {
      const key = a.tags.includes("many") ? `many:${word(a)}` : a.src;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(a);
    }
    this.cards = [...groups.values()];
  }

  get size() {
    return this.cards.length;
  }

  /**
   * The next card not dealt yet (a single cut-out, or a whole "many" group).
   * With `want`, a matching card is dealt first if one is still in the deck.
   */
  deal(want?: (a: Asset) => boolean): Asset[] | undefined {
    if (!this.cards.length) return undefined;
    if (this.used.size === this.cards.length) this.used.clear(); // all dealt: shuffle back in
    let i = want ? this.cards.findIndex((c, k) => !this.used.has(k) && c.some(want)) : -1;
    if (i < 0) {
      while (this.used.has(this.next % this.cards.length)) this.next++;
      i = this.next % this.cards.length;
      this.next++;
    }
    this.used.add(i);
    return this.cards[i];
  }
}

export function cutoutsOf(...topics: string[]): Asset[] {
  return topics.flatMap((t) => TOPICS[t] ?? []).filter((a) => a.cutout);
}

/** A topic's own cut-outs, or the shared ones from "vibe" (the fruit) when it has none. */
export function cutoutsOrVibe(...topics: string[]): Asset[] {
  const own = cutoutsOf(...topics);
  return own.length ? own : cutoutsOf("vibe");
}

/** Other words a story might use for a fruit (the cut-out's own word always counts). */
const FRUIT_WORDS: Record<string, string[]> = {
  blackberry: ["blackberr"],
  cherries: ["cherr", "amarena"],
  maracuya: ["maracuya", "passion fruit"],
  chocolate: ["chocolate", "fondente", "cacao"],
  lemon: ["lemon", "limon"],
  fig: ["fig"],
};

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** The fruit a cut-out shows, from its Figma name: "Fruit · lemon slice · 7cm" is "lemon", "Pistachio open · many" is "pistachio". */
export function fruitOf(a: Asset): string {
  const part = a.name
    .split(/\s*[·•|]\s*/)
    .map((p) => plain(p.trim()))
    .find((p) => p && p !== "fruit" && !/^\d/.test(p) && !a.tags.includes(p));
  return (part ?? "").split(/\s+/)[0];
}

/**
 * The fruit for one story: its own cut-outs from Figma, plus the shared ones
 * whose fruit is in it (a flavor's name, what's inside, the notes). A matcha
 * story gets matcha, not a banana. None at all if nothing matches.
 */
/** A story's own cut-outs from Notion (transparent PNGs in its Media), to fall with its fruit. */
export function storyCutouts(story: string): Asset[] {
  return (NOTION[story] ?? []).filter((m) => m.cutout).map(notionAsset);
}

export function cutoutsForStory(slug: string, text: string): Asset[] {
  const words = ` ${plain(text)} `;
  const has = (w: string) => (w.length <= 3 ? new RegExp(`\\b${w}s?\\b`).test(words) : words.includes(w));
  const shared = cutoutsOf("vibe").filter((a) => {
    const fruit = fruitOf(a);
    return fruit && (FRUIT_WORDS[fruit] ?? [fruit]).some(has);
  });
  return [...cutoutsOf(slug), ...shared];
}

/** Every topic at once, for the home page. */
export function allTopics(): string[] {
  return Object.keys(TOPICS);
}

/** The photo's own shape as a CSS aspect ratio, kept within what a frame can show. */
export function ratioOf(asset: Asset): string {
  const r = Math.min(2, Math.max(0.6, asset.w / asset.h));
  return `${Math.round(r * 1000)} / 1000`;
}

const aspect = (ratio: string) => {
  const [w, h] = ratio.split("/").map((n) => Number(n.trim()));
  return w / (h || 1);
};

/**
 * Hands out a topic's photos to the spots on a page, best shape first: each
 * spot asks for a shape and gets the remaining photo closest to it. A photo
 * tagged "hero" goes to the first spot that asks for it, "wide" ones to wide
 * spots. `active` is false when the topic has no photos yet, so the page keeps
 * its gray placeholders instead of dropping them.
 */
export class Picker {
  private left: Asset[];
  readonly active: boolean;

  constructor(photos: Asset[]) {
    this.left = [...photos];
    this.active = photos.length > 0;
  }

  take(ratio: string, prefer?: "hero" | "wide" | "tall"): Asset | undefined {
    if (this.left.length === 0) return undefined;
    let i = prefer ? this.left.findIndex((a) => a.tags.includes(prefer)) : -1;
    if (i < 0) {
      // Keep tagged photos for the spots that ask for them, unless nothing else is left.
      const target = Math.log(aspect(ratio));
      const untagged = this.left.some((a) => a.tags.length === 0);
      let best = Infinity;
      this.left.forEach((a, j) => {
        if (untagged && a.tags.length) return;
        const d = Math.abs(Math.log(a.w / a.h) - target);
        if (d < best) [best, i] = [d, j];
      });
    }
    return this.left.splice(i, 1)[0];
  }

  /** The first photo in the topic order (top left in Figma). */
  first(): Asset | undefined {
    const i = this.left.findIndex((a) => a.tags.includes("hero"));
    return this.left.splice(i < 0 ? 0 : i, 1)[0];
  }

  rest(): Asset[] {
    return this.left.splice(0);
  }
}

/**
 * True for a cut-out that looks heavy (dark and solid: the sandwich, a bar of
 * chocolate, a bowl of blackberries), and any flavor's own cut-out (the gelato,
 * served). It sits low on its circle, the circle
 * above and behind it, instead of floating over the top. Weights come from
 * scripts/cutout-weight.mjs.
 */
export function isHeavy(src: string | undefined): boolean {
  if (!src) return false;
  // A flavor's own cut-out is the gelato itself, served (a bowl, a ramekin, a sandwich): it always settles, however pale.
  if (src.startsWith("/media/flavors/")) return true;
  return ((cutoutWeight as Record<string, number>)[src] ?? 0) >= 0.38;
}

/**
 * A fruit at its real size on a colored circle, next to the others: an 11 cm
 * lemon nearly fills the circle, a 2.5 cm pistachio is small. A small thing
 * that comes in numbers (tagged "many") comes as a little pile of its group.
 */
export function fruitOnCircle(fruit: Asset, cutouts: Asset[]) {
  const size = Math.min(100, Math.max(16, ((fruit.cm ?? 8) / 11) * 90));
  const pile = fruit.tags.includes("many") ? groupOf(fruit, cutouts).map((a) => a.src) : undefined;
  return { src: fruit.src, size, pile: pile?.length ? pile : undefined };
}
