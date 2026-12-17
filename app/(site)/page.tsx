import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { Timeline, type TimelineStop } from "@/components/mood/Timeline";
import { WhereMap } from "@/components/mood/WhereMap";
import { FullWord, Pile, type PileItem } from "@/components/mood/Pile";
import { cutoutTile, photoTile, videoTile, WordBreak } from "@/components/mood/PileTiles";
import { getSiteSettings } from "@/lib/sanity/queries";
import { allTopics, type Asset, cutoutsOf, flavorCutout, storyCutouts, dealByWeight, dealPageMedia, pageMediaAt, photosOf } from "@/lib/figma-photos";

export const metadata: Metadata = pageMetadata({
  description: siteConfig.description,
  path: "/",
  imageAlt: `${siteConfig.name}: small-batch gelato, made in Brooklyn`,
});

/** The rain mixes everything in the Figma Assets page: the "vibe" section first, then every story. */
const TOPICS = ["vibe", ...allTopics().filter((t) => t !== "vibe" && t !== "pints")];
// The home's own photos and videos, from the Homepage page in Notion: the ones
// above its first heading (until it has some, the stories' photos) are dealt to
// the rains that show them, each in proportion to how long it lasts, so the
// photos come at the same pace all down the page and none shows twice.
// The old photos under its "History" heading (the first) are the album; the
// one under "Background" (the second) is the town the zoom opens onto; the
// ones under "Me" (the third) are pictures of me, for "Leandro" only;
// the ones under "People" (the fourth) are people together, all under the word PEOPLE.
const HISTORY = 0;
const BACKGROUND = 1;
const ME = 2;
const PEOPLE = 3;
const POOL = dealPageMedia("home", 1, photosOf(...TOPICS), [HISTORY, BACKGROUND, ME, PEOPLE])[0];
const OF_ME = pageMediaAt("home", ME);
const OF_PEOPLE = pageMediaAt("home", PEOPLE);
const ALBUM = pageMediaAt("home", HISTORY);

/**
 * The home page is the manifesto, then me: runs of photos broken by big words
 * (JOY, MEMORIES, NOW, PEOPLE, FOOD, HOME, then LEANDRO), each word a row of
 * its own across the page with its few lines beside it, then the town the
 * name comes from, then the call to action. Visit only this page and you
 * should still know what Adelina feels like and who makes it.
 */

/**
 * Leandro's own words for the parts about him, one string per paragraph.
 * Empty until he writes them; in development a marked box shows where each goes.
 */
/**
 * The big words that break the home's grid, each with a short hook: few
 * words, each carrying more (JOY, NOW and summer are one; FOOD is joy, not
 * candy; HOME is Argentina, and is the line that opens the Villa Adelina
 * story). `photos` is
 * how many of its own photos follow it: many, small, with room around them. DRAFTS for
 * Leandro to edit.
 */
const WORDS: { word: string; note: string; photos: number }[] = [
  {
    word: "now",
    note: "A summer night, a cone, a smile before the first bite. It melts, so you can’t save it for later: you eat it now, with whoever’s there.",
    photos: 12,
  },
  {
    word: "food",
    note: "Food is joy, not candy. A lemon should taste like a lemon: fruit first, real milk, only the sugar it needs.",
    photos: 12,
  },
  {
    word: "people",
    note: "Put a tub in the middle of a table. Spoons come out, strangers start talking. The gelato is gone in ten minutes; the conversation isn’t.",
    photos: 16,
  },
];
const WITH_PHOTOS = WORDS;
/** HOME isn't one of the words: it's the huge line that opens the Villa Adelina story, with Argentina in its first stop. */
const HOME_LINE = "Home is Villa Adelina";

/** Screens each GELATO word lasts: keep in step with BLOCK in GelatoIs (a client file, so its values can't be imported here). */
const SCREENS_PER_WORD = 1.6;
/** Screens a rain beside a lane lasts, from its rows (as Rain sizes itself). */
const laneScreens = (rows: number) => rows * 0.45 + 0.6;
// The runs that take from the pool, each weighted by how long it lasts. "Me"
// and "People" only take from it while Notion has none of their own.
const TAKERS = [
  { key: "gelato", screens: (WITH_PHOTOS.length + 1) * SCREENS_PER_WORD },
  ...(OF_ME.length ? [] : [{ key: "me", screens: laneScreens(2) }]),
  ...(OF_PEOPLE.length ? [] : [{ key: "people", screens: laneScreens(2) }]),
];
// The Blackberry close-up goes with FOOD, not near the end: the page already ends on a scoop of Blackberry.
const BLACKBERRY = "fc036563d47c";
const isBlackberry = (a: Asset) => a.src.includes(BLACKBERRY);
const DEALT = dealByWeight(POOL.filter((a) => !isBlackberry(a)), TAKERS.map((t) => t.screens));
const share = (key: string) => DEALT[TAKERS.findIndex((t) => t.key === key)] ?? [];
const RAIN = {
  gelato: share("gelato"),
  me: OF_ME.length ? OF_ME : share("me"),
  people: OF_PEOPLE.length ? OF_PEOPLE : share("people"),
};

// DRAFTS from Leandro's notes, for him to edit: nothing here is final.
const ABOUT_WHO: string[] = [
  "I’m from Argentina, and I live in New York. For many years I worked as a graphic designer.",
  "Then I took a master class with Morgan Morano, the gelato chef, and something clicked. I wanted to make things with my hands again, things you can share across a table.",
  "So now I make gelato, in small batches, in Brooklyn.",
];
// The stops of the origin timeline. The first is the map; each after it
// takes the next photo under "History" in Notion, in the same order.
const ABOUT_TOWN: Omit<TimelineStop, "photo" | "visual">[] = [
  {
    when: "Where",
    label: "Villa Adelina, Buenos Aires, Argentina",
    text: [
      "I was born and raised in Villa Adelina, a small town on the edge of Buenos Aires, in Argentina. About 5,300 miles south of Brooklyn, where I make gelato now.",
      "In Argentina, helado is a habit: after dinner a kilo arrives at the door and everyone digs in. One spoonful and I’m back there.",
    ],
  },
  {
    when: "1909",
    text: [
      "The town grew around a train station that opened in 1909.",
      "The station was named after a girl, Adelina Munro Drysdale. Her grandfather, Duncan Munro, ran the railway, and he gave the stop her name. The town that grew around it kept it.",
    ],
  },
  {
    when: "1925",
    label: "Tuy, 1925 → Villa Adelina",
    text: [
      "My grandfather Marci came from Spain and made his life in Villa Adelina. He built a home there, for himself, for his family, and for me.",
      "Behind the house was his quinta. Vegetables he grew, fruit trees he planted over the years. And a lemon tree.",
    ],
  },
  {
    when: "Summers",
    label: "Summers at the quinta",
    text: [
      "Every summer we picked the lemons together and turned them into sorbet. When I zest a lemon now, I’m a kid again, standing next to him.",
    ],
  },
  {
    when: "Today",
    text: [
      "The station is still there, and trains still stop at Adelina’s name. A whole town named after a granddaughter. I can’t think of anything more joyful, so I borrowed it.",
    ],
  },
];
const STOPS: TimelineStop[] = ABOUT_TOWN.map((stop, i) =>
  i === 0 ? { ...stop, visual: <WhereMap /> } : { ...stop, photo: ALBUM[i - 1] },
);
/** Each big word's photos: its share of the opening's, plus the Blackberry close-up under FOOD and every picture of people under PEOPLE. */
const OPENING = ((all) => {
  const groups = WITH_PHOTOS.length;
  const food = WITH_PHOTOS.findIndex((line) => line.word === "food");
  const people = WITH_PHOTOS.findIndex((line) => line.word === "people");
  return WITH_PHOTOS.map((_, g) => [
    ...all.filter((_, i) => i % groups === g),
    ...(g === food ? POOL.filter(isBlackberry) : []),
    ...(g === people ? RAIN.people : []),
  ]);
})(DEALT[0] ?? []);

export default async function HomePage({ searchParams }: { searchParams: Promise<{ hero?: string }> }) {
  // To compare (2026-12-15): ?hero=tile puts the video in the pile, as its first tile, instead of behind GELATO.
  const tile = (await searchParams).hero === "tile";
  const settings = await getSiteSettings();
  // Cut-outs on bright circles, mixed in among the photo rectangles: one after every third photo.
  const cutouts = [...storyCutouts("adelina-sandwich"), ...cutoutsOf("vibe")].filter(
    // Not small things that come by the handful (pistachios, blackberries): a whole circle of one is a giant.
    (c) => !c.tags.includes("many"),
  );
  let n = 0;
  let c = 0;
  const photos = (list: Asset[]) =>
    list
      .filter((p) => p.src && !p.cutout)
      .flatMap((p) => {
        const tile = photoTile(p, n++);
        return n % 3 === 0 && cutouts.length ? [tile, cutoutTile(cutouts[c % cutouts.length], c++)] : [tile];
      });

  // The runs of photos, in reading order: each big word comes before its own few photos, a row of its own across the page.
  // People photos first under PEOPLE, so a short run still shows people; the Blackberry close-up first under FOOD.
  const pick = (list: Asset[], word: string, count: number) => {
    const first = word === "people" ? RAIN.people : word === "food" ? POOL.filter(isBlackberry) : [];
    return [...first.filter((a) => list.includes(a)), ...list.filter((a) => !first.includes(a))].slice(0, count);
  };
  // Each chapter's first photo (a still, not a video) is its face, big beside the hook; the rest go small after it.
  const chapter = (list: Asset[]) => {
    const anchor = list.find((p) => p.src && !p.cutout && !p.video);
    return { anchor, rest: list.filter((p) => p !== anchor) };
  };
  const runs: { word: string; body: string[]; heading?: boolean; anchor?: Asset; items: PileItem[] }[] = [
    ...WITH_PHOTOS.map((line, i) => {
      const { anchor, rest } = chapter(pick(OPENING[i], line.word, line.photos + 1));
      return {
        word: line.word,
        body: [line.note],
        anchor,
        items: [...(i === 0 && tile ? [videoTile("/video/gelato.mp4", "/video/gelato.jpg")] : []), ...photos(rest)],
      };
    }),
    (() => {
      const { anchor, rest } = chapter(RAIN.me.slice(0, 11));
      return { word: settings.chefName.split(" ")[0], body: ABOUT_WHO, heading: true, anchor, items: photos(rest) };
    })(),
  ];

  // The page ends on a scoop of Blackberry: its own cut-out, from its recipe page.
  const lastScoop = flavorCutout("blackberry-gelato");

  return (
    <div className="overflow-x-clip">
      {/* The site opens on the word GELATO over the whole screen of gelato being made: the only thing on the page that big. */}
      <h1 className="sr-only">Adelina gelato</h1>
      {/* The first screen is the video alone: the header's logo sits huge over it, then shrinks up top. */}
      {tile ? <FullWord /> : <FullWord video="/video/gelato.mp4" poster="/video/gelato.jpg" />}

      {/* Then runs of photos, never touching, each opened by a big word across the page. A breath after the video first. */}
      <div className={tile ? undefined : "mt-[10vw] md:mt-[6vw]"}>
        {runs.map((run, i) => (
          <section key={run.word} className={i ? "mt-[16vw] md:mt-[10vw]" : undefined}>
            <WordBreak word={run.word} body={run.body} i={i} anchor={run.anchor} heading={run.heading} />
            <div className="mt-[10vw] md:mt-[6vw]">
              <Pile items={run.items} small />
            </div>
          </section>
        ))}
      </div>

      {/* HOME: the origin, one sideways ride, the huge line pulling the timeline in after it. */}
      <div className="night relative z-20 mt-[16vw] md:mt-[10vw]" data-header-tone="light">
        <Timeline line={HOME_LINE} stops={STOPS} />
      </div>


      {/* The call to action: the last thing on the page, the biggest words after GELATO, and at its right a scoop of
          Blackberry resting on the floor (the bottom of the screen), so the page ends on a scoop. */}
      <section className="relative mt-[14vw] flex min-h-svh flex-col overflow-hidden px-6 sm:px-10 md:px-[5vw] lg:justify-center">
        <div className="relative z-10">
          <h2 className="max-w-[14ch] text-balance uppercase leading-[0.85] tracking-[-0.02em] text-[clamp(3.6rem,11vw,13rem)] lg:max-w-[9ch] lg:text-[clamp(5rem,9vw,11rem)]">
            The next scoop could be yours
          </h2>
          <NextLinks />
        </div>
        {lastScoop && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={lastScoop.src}
            alt="A bowl of Blackberry gelato with blackberries on top"
            className="ml-auto mt-auto w-[82vw] max-w-[34rem] translate-y-[6%] pt-12 lg:absolute lg:right-[3vw] lg:bottom-0 lg:w-[min(36vw,42rem)] lg:max-w-none lg:pt-0"
          />
        )}
      </section>
    </div>
  );
}

function NextLinks() {
  return (
    <>
      <div className="mt-12 flex flex-wrap gap-4 md:mt-16">
        <Link href="/book" className="bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:opacity-80">
          Plan your gelato
        </Link>
        {siteConfig.shopOpen && (
          <Link
            href="/shop"
            className="border border-tinta bg-surface px-8 py-4 text-small uppercase tracking-[0.02em] transition-colors hover:bg-tinta hover:text-crema"
          >
            Get a pint
          </Link>
        )}
      </div>
      <p className="mt-6 flex flex-wrap gap-x-6 text-small uppercase tracking-[0.02em]">
        <Link href="/stories" className="underline underline-offset-4 hover:opacity-60">
          Read the stories &rarr;
        </Link>
        <Link href="/flavors" className="underline underline-offset-4 hover:opacity-60">
          See the flavors &rarr;
        </Link>
      </p>
    </>
  );
}
