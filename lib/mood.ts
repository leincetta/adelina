import type { LoreKind } from "@/components/lore/LoreObject";
import { STORY_LORE } from "@/lib/lore";
import { storyWhen } from "@/lib/story-theme";
import type { Story } from "@/lib/types";
import { cutoutWidth, Deck, ratioOf, type Asset, type Picker } from "@/lib/figma-photos";

/**
 * Mood boards: the layouts every page is built from. A board is a 12-column
 * grid on desktop (6 on phones) with photos, text and gelato placed on
 * purpose, overlapping a little, plus loose objects (fruit, spoons) that
 * fall across it while you scroll.
 *
 * Photos are gray placeholders until a real image is set with `src`. Each
 * placeholder's label says what kind of photo belongs there.
 */

interface Place {
  /** Desktop columns, e.g. "1 / span 7". */
  c: string;
  /** Desktop row. */
  r: number;
  /** Desktop top offset, for overlap (e.g. "-6vw"). */
  mt?: string;
  /** Phone columns, out of 6. Defaults to full width. */
  cm?: string;
}

export type Tile = Place &
  (
    | {
        type: "photo";
        label: string;
        ratio: string;
        effect: "reveal" | "parallax";
        speed?: number;
        rotate?: number;
        src?: string;
      }
    | { type: "merge"; label: string; ratio: string; src?: string }
    | {
        type: "text";
        title: string;
        body?: string;
        href?: string;
        cta?: string;
        /** Small label above the title (date, place). */
        kicker?: string;
        /** h1 for the first board on a page, h2 otherwise. */
        as?: "h1" | "h2";
      }
  );

export interface Thing {
  kind: LoreKind;
  /** Position and width as percentages of the board. */
  left: number;
  top: number;
  width: number;
  effect: "fall" | "drift";
  spin?: number;
  speed?: number;
  rotate?: number;
  /** A transparent cut-out from Figma, drawn instead of the `kind` shape. */
  src?: string;
  /** CSS width when the cut-out has a real size, so everything falls to the same scale. */
  size?: string;
}

export interface Board {
  tiles: Tile[];
  things: Thing[];
  /** The story's fruit color, used for the gelato pieces. */
  accent?: string;
}

/** Flips a desktop column span to the other side of the 12-column grid. */
function mirror(c: string): string {
  const m = c.match(/^(\d+)\s*\/\s*span\s*(\d+)$/);
  if (!m) return c;
  const [start, span] = [Number(m[1]), Number(m[2])];
  return `${14 - start - span} / span ${span}`;
}

const OBJECT_KINDS: LoreKind[] = [
  "lemon",
  "lemon-slice",
  "spoon",
  "berries",
  "maracuya",
  "cherry",
  "cheese",
  "prosecco",
  "wrapped-sandwich",
];

/** The fruit and objects that belong to a story, from its lore. */
export function storyObjects(slug: string): LoreKind[] {
  const kinds = (STORY_LORE[slug] ?? []).map((i) => i.kind).filter((k) => OBJECT_KINDS.includes(k));
  const unique = [...new Set(kinds)];
  return unique.length ? unique : ["spoon", "lemon-slice"];
}

/** Captions written for a story's polaroids, reused as photo labels. */
function storyCaptions(slug: string): string[] {
  return (STORY_LORE[slug] ?? []).map((i) => i.caption).filter((c): c is string => Boolean(c));
}

const THING_SPOTS: Omit<Thing, "kind">[] = [
  { left: 88, top: 2, width: 7, effect: "fall", spin: 220, speed: 1.2, rotate: -10 },
  { left: 40, top: 34, width: 9, effect: "fall", spin: -160, speed: 0.8, rotate: 20 },
  { left: 2, top: 62, width: 8, effect: "drift", spin: 30, speed: 1, rotate: -20 },
  { left: 70, top: 78, width: 6, effect: "fall", spin: 300, speed: 1.5, rotate: 5 },
];

function things(kinds: LoreKind[], flip: boolean, count = 3): Thing[] {
  return THING_SPOTS.slice(0, count).map((spot, i) => ({
    ...spot,
    left: flip ? 100 - spot.left - spot.width : spot.left,
    kind: kinds[i % kinds.length],
  }));
}

type TextTile = Extract<Tile, { type: "text" }>;
type TextContent = Omit<TextTile, "type" | "c" | "r" | "mt" | "cm">;

/**
 * The standard board: a title with one line beside a tall photo, then a row
 * of three (one with the gelato sliding onto it), then a wide photo, with
 * objects falling through. `flip` mirrors it so boards alternate sides.
 */
export function textBoard(
  text: TextContent,
  labels: string[],
  objects: LoreKind[],
  options: { flip?: boolean; accent?: string; src?: string } = {},
): Board {
  const flip = Boolean(options.flip);
  const f = (c: string) => (flip ? mirror(c) : c);
  const l = (i: number, fallback: string) => labels[i] ?? fallback;

  const tiles: Tile[] = [
    { type: "text", c: f("1 / span 7"), r: 1, ...text },
    { type: "photo", c: f("8 / span 5"), r: 1, cm: "2 / -1", ratio: "4/5", effect: "reveal", label: l(0, "The table"), src: options.src },
    { type: "photo", c: f("1 / span 4"), r: 2, mt: "-4vw", cm: "1 / span 4", ratio: "3/4", effect: "parallax", speed: 1.2, rotate: flip ? 2 : -2, label: l(1, "The people") },
    { type: "merge", c: f("6 / span 4"), r: 2, mt: "8vw", cm: "2 / -1", ratio: "1/1", label: l(2, "Hands, a spoon") },
    { type: "photo", c: f("10 / span 3"), r: 2, mt: "-2vw", cm: "4 / -1", ratio: "2/3", effect: "parallax", speed: -0.8, label: l(3, "A detail") },
    { type: "photo", c: f("2 / span 9"), r: 3, mt: "6vw", ratio: "16/9", effect: "reveal", label: l(4, "The place") },
  ];

  return { tiles, things: things(objects, flip, 4), accent: options.accent };
}

/** A story as a board, for the home page: its title, its punctum, its fruit. */
export function storyBoard(story: Story, index: number): Board {
  const captions = storyCaptions(story.slug);
  return textBoard(
    {
      title: story.title,
      kicker: [storyWhen(story), story.place].filter(Boolean).join(" · "),
      body: story.punctum ?? story.dek,
      href: `/stories/${story.slug}`,
      cta: "Read the story",
    },
    [captions[0] ?? "The table", "The people", captions[1] ?? "Hands, a spoon", "A detail", story.place ?? "The place"],
    storyObjects(story.slug),
    { flip: index % 2 === 1, accent: story.theme.accent },
  );
}

/** A shorter board for the Stories index: title, one big photo and two small ones. */
export function storyRow(story: Story, index: number): Board {
  const flip = index % 2 === 1;
  const f = (c: string) => (flip ? mirror(c) : c);
  const captions = storyCaptions(story.slug);

  return {
    accent: story.theme.accent,
    things: things(storyObjects(story.slug), flip, 2),
    tiles: [
      { type: "photo", c: f("1 / span 5"), r: 1, ratio: "4/5", effect: "reveal", label: captions[0] ?? "The table" },
      {
        type: "text",
        c: f("6 / span 7"),
        r: 1,
        mt: "4vw",
        title: story.title,
        kicker: [storyWhen(story), story.place].filter(Boolean).join(" · "),
        body: story.dek,
        href: `/stories/${story.slug}`,
        cta: "Read the story",
      },
      { type: "merge", c: f("9 / span 4"), r: 2, mt: "2vw", cm: "3 / -1", ratio: "1/1", label: captions[1] ?? "The gelato" },
      { type: "photo", c: f("4 / span 3"), r: 2, mt: "-8vw", cm: "1 / span 3", ratio: "3/4", effect: "parallax", speed: 1.4, rotate: flip ? -3 : 3, label: "A detail" },
    ],
  };
}

/** A page opener: a huge title on the left, a pile of photos on the right. */
export function heroBoard(
  title: string,
  body: string | undefined,
  labels: string[],
  objects: LoreKind[],
  options: { cta?: string; href?: string; kicker?: string; accent?: string } = {},
): Board {
  const l = (i: number) => labels[i] ?? "Photo";
  return {
    accent: options.accent,
    things: things(objects, false, 4),
    tiles: [
      { type: "text", c: "1 / span 7", r: 1, mt: "10vw", title, body, as: "h1", cta: options.cta, href: options.href, kicker: options.kicker },
      { type: "photo", c: "8 / span 5", r: 1, cm: "2 / -1", ratio: "3/4", effect: "reveal", label: l(0) },
      { type: "photo", c: "1 / span 3", r: 2, mt: "4vw", cm: "1 / span 3", ratio: "1/1", effect: "parallax", speed: 1.5, rotate: -4, label: l(1) },
      { type: "merge", c: "5 / span 4", r: 2, mt: "-6vw", cm: "3 / -1", ratio: "4/5", label: l(2) },
      { type: "photo", c: "10 / span 3", r: 2, mt: "-12vw", cm: "2 / span 4", ratio: "2/3", effect: "parallax", speed: -1, rotate: 3, label: l(3) },
    ],
  };
}

/** A strip of photos with no text, to give a page room to breathe. */
export function photoStrip(labels: string[], objects: LoreKind[], flip = false): Board {
  const f = (c: string) => (flip ? mirror(c) : c);
  const l = (i: number) => labels[i] ?? "Photo";
  return {
    things: things(objects, flip, 2),
    tiles: [
      { type: "photo", c: f("1 / span 5"), r: 1, cm: "1 / span 4", ratio: "4/5", effect: "parallax", speed: 0.6, label: l(0) },
      { type: "photo", c: f("7 / span 6"), r: 1, mt: "10vw", cm: "2 / -1", ratio: "4/3", effect: "reveal", label: l(1) },
      { type: "photo", c: f("4 / span 4"), r: 2, mt: "-8vw", cm: "3 / -1", ratio: "1/1", effect: "parallax", speed: 1.6, rotate: 3, label: l(2) },
    ],
  };
}

/**
 * Puts real photos into a board: each photo spot gets the remaining photo
 * closest to its shape (the first spot gets `main`, or one tagged "hero") and takes
 * on that photo's own shape. Once a topic has photos, spots left without one
 * are dropped instead of showing gray. Cut-outs replace the drawn objects.
 */
/** Offsets for the pieces of a falling handful, so they spread and tumble apart. */
const HANDFUL = [
  { dx: 0, dy: 0, spin: 1, speed: 1, rotate: 0 },
  { dx: 4, dy: 3, spin: -1.3, speed: 0.7, rotate: 40 },
  { dx: -3, dy: 6, spin: 0.8, speed: 1.4, rotate: -25 },
  { dx: 6, dy: 9, spin: -0.6, speed: 1.1, rotate: 70 },
];

const CUTOUT_NAMES: Partial<Record<LoreKind, RegExp>> = {
  lemon: /\blemon\b(?!\s*slice)/i,
  "lemon-slice": /lemon slice/i,
  berries: /blackberr/i,
  maracuya: /maracuy|passion/i,
  cherry: /cherr/i,
};

/** Whether a cut-out is the fruit a story's lore asks for, by its Figma name. */
function isKind(kind: LoreKind) {
  const name = CUTOUT_NAMES[kind];
  return name ? (a: Asset) => name.test(a.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) : undefined;
}

export function fillBoard(board: Board, pick: Picker, cutouts: Asset[] | Deck = [], main?: Asset): Board {
  // Share one deck across a page's boards so the fruit doesn't repeat from board to board.
  const deck = cutouts instanceof Deck ? cutouts : new Deck(cutouts);
  let first = true;
  const tiles = board.tiles.flatMap((tile): Tile[] => {
    if (tile.type === "text") return [tile];
    if (tile.src) return [tile];
    const photo = first && main ? main : pick.take(tile.ratio, first ? "hero" : undefined);
    first = false;
    if (photo) return [{ ...tile, src: photo.src, ratio: ratioOf(photo) }];
    return pick.active ? [] : [tile];
  });
  // Each falling object becomes a cut-out: the one whose Figma name matches the
  // story's fruit if there is one (Sala's passion fruit falls as passion fruit), otherwise the next one
  // in the deck, so no fruit shows up twice before every other has had a turn.
  const things = deck.size
    ? board.things.flatMap((t): Thing[] => {
        const card = deck.deal(isKind(t.kind))!;
        const cut = card[0];
        // Tagged "still" in Figma (powder, a cup): floats upright instead of tumbling.
        if (cut.tags.includes("still")) return [{ ...t, src: cut.src, size: cutoutWidth(cut), effect: "drift", spin: 0, rotate: 0 }];
        // Tagged "many" (a pistachio): a loose handful, each with its own spin and speed.
        if (cut.tags.includes("many")) {
          const group = card;
          return HANDFUL.map((h, k) => ({
            ...t,
            left: Math.min(t.left + h.dx, 96),
            top: Math.min(t.top + h.dy, 96),
            width: t.width * 0.45,
            spin: (t.spin ?? 200) * h.spin,
            speed: (t.speed ?? 1) * h.speed,
            rotate: (t.rotate ?? 0) + h.rotate,
            src: group[k % group.length].src,
            size: cutoutWidth(group[k % group.length]),
          }));
        }
        return [{ ...t, src: cut.src, size: cutoutWidth(cut) }];
      })
    : board.things;
  return { ...board, tiles, things };
}
