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
}

const TOPICS = (data as { topics: Record<string, Asset[]> }).topics;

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
