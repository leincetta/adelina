import data from "./figma-photos.json";

/**
 * Images from the "Assets" page of the Adelina brand file in Figma, one list
 * per topic (Figma section): each story by slug, plus "vibe", "me",
 * "kitchen" and "pints". Pulled in by `npm run figma:sync`, in the order they
 * sit in the section (top left first).
 */
export interface Asset {
  src: string;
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

const TOPICS = (data as { topics: Record<string, Asset[]> }).topics;
const HANDWRITING = ((data as { handwriting?: Record<string, Note[]> }).handwriting ?? {}) as Record<string, Note[]>;

/** A story's handwritten notes, by slot. */
export function handwritingOf(story: string): Record<string, Note> {
  return Object.fromEntries((HANDWRITING[story] ?? []).map((n) => [n.slot, n]));
}

export function photosOf(...topics: string[]): Asset[] {
  return topics.flatMap((t) => TOPICS[t] ?? []).filter((a) => !a.cutout);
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
 * One centimeter of real fruit on screen. Every falling cut-out is drawn with
 * it, so they keep their real proportions to each other at any screen size: a
 * cherry is never bigger than a lemon slice.
 */
export const CM = "clamp(0.9rem, 2vw, 1.75rem)";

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
    for (const a of cutouts) {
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
