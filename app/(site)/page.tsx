import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { Timeline, type TimelineStop } from "@/components/mood/Timeline";
import { WhereMap } from "@/components/mood/WhereMap";
import type { GelatoLine } from "@/components/mood/GelatoIs";
import { FullWord, Pile, type PileItem } from "@/components/mood/Pile";
import { bigPartTile, cutoutTile, photoTile, videoTile, wordTile } from "@/components/mood/PileTiles";
import { GalleryScene } from "@/components/mood/Scenes";
import { getAllFlavors, getSiteSettings } from "@/lib/sanity/queries";
import { allTopics, type Asset, cutoutsOf, flavorCutout, storyCutouts, dealByWeight, dealPageMedia, flavorMedia, pageMediaAt, photosOf } from "@/lib/figma-photos";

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
// ones under "Me" (the third) are pictures of me, for "Hi, I'm Leandro" only;
// the ones under "People" (the fourth) are people together, for "People, not shelves".
const HISTORY = 0;
const BACKGROUND = 1;
const ME = 2;
const PEOPLE = 3;
const POOL = dealPageMedia("home", 1, photosOf(...TOPICS), [HISTORY, BACKGROUND, ME, PEOPLE])[0];
const OF_ME = pageMediaAt("home", ME);
const OF_PEOPLE = pageMediaAt("home", PEOPLE);
const ALBUM = pageMediaAt("home", HISTORY);

/**
 * The home page is the manifesto, then me: a few lines that hold still while
 * photos and fruit fall past, then who I am, the town the name comes from,
 * gelato in Argentina and why I do this, each held in a clear lane. Visit only
 * this page and you should still know what Adelina feels like and who makes it.
 */

/**
 * Leandro's own words for the parts about him, one string per paragraph.
 * Empty until he writes them; in development a marked box shows where each goes.
 */
/**
 * What gelato is, one line at a time after the word "Gelato", each with a few
 * plain sentences under it: me explaining to someone why I do this, and why
 * not a shop. DRAFTS for Leandro to edit.
 */
const GELATO_IS: GelatoLine[] = [
  {
    word: "joy",
    note: "Think of the last time someone handed you a cone. You were smiling before the first bite. That face is what I’m after.",
  },
  {
    word: "memories",
    note: "One spoonful and you’re eight years old again, on a summer night, with the people who raised you. Everyone has a flavor that takes them somewhere.",
  },
  {
    word: "now",
    note: "It melts. You can’t keep it for later or leave it on a shelf. You eat it now, with whoever’s there, and I love that it makes you stop for a minute.",
  },
  {
    word: "people",
    note: "Put a tub in the middle of a table and watch. Spoons come out, people lean in, strangers start talking. The gelato is gone in ten minutes; the conversation isn’t.",
  },
  {
    word: "food",
    note: "Not candy. If it’s lemon, it should taste like a lemon. Fruit first, real milk, only the sugar it needs. Something I’d make for my own family.",
  },
  {
    word: "home",
    note: "Adelina is not an ice cream shop. A shop waits for you to come in. I’d rather come to you: your kitchen, your birthday, your Sunday lunch. I bring the gelato, and we make the story together.",
  },
];

/** Screens each GELATO word lasts: keep in step with BLOCK in GelatoIs (a client file, so its values can't be imported here). */
const SCREENS_PER_WORD = 1.6;
/** Screens a rain beside a lane lasts, from its rows (as Rain sizes itself). */
const laneScreens = (rows: number) => rows * 0.45 + 0.6;
// The rains that take from the pool, each weighted by how long it lasts. "Me"
// and "People" only take from it while Notion has none of their own.
const TAKERS = [
  { key: "gelato", screens: (GELATO_IS.length + 1) * SCREENS_PER_WORD },
  ...(OF_ME.length ? [] : [{ key: "me", screens: laneScreens(2) }]),
  { key: "argentina", screens: laneScreens(2) },
  ...(OF_PEOPLE.length ? [] : [{ key: "people", screens: laneScreens(2) }]),
  { key: "next", screens: laneScreens(3) },
];
// The Blackberry close-up goes with FOOD, not near the end: the page already ends on a scoop of Blackberry.
const BLACKBERRY = "fc036563d47c";
const isBlackberry = (a: Asset) => a.src.includes(BLACKBERRY);
const DEALT = dealByWeight(POOL.filter((a) => !isBlackberry(a)), TAKERS.map((t) => t.screens));
const share = (key: string) => DEALT[TAKERS.findIndex((t) => t.key === key)] ?? [];
const RAIN = {
  gelato: share("gelato"),
  me: OF_ME.length ? OF_ME : share("me"),
  argentina: share("argentina"),
  people: OF_PEOPLE.length ? OF_PEOPLE : share("people"),
  next: share("next"),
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
const ABOUT_ARGENTINA: string[] = [
  "In Argentina, helado isn’t a treat you have once in a while. It’s a habit.",
  "Italian families brought it over generations ago, and it stayed. Every neighborhood has its heladería, open late. After dinner someone says “¿pedimos helado?”, and a kilo arrives at the door, packed with dulce de leche, chocolate and lemon, for everyone to dig into.",
  "That’s where I learned what gelato is for: sitting around a table, passing the spoon.",
];
const ABOUT_WHY: string[] = [
  "What moves me is people. The table, the conversation, the moment that shows up when something cold and sweet lands in the middle of it.",
  "Gelato is the excuse. The point is being together, and making a little joy while we’re at it.",
];

/** What GELATO's words and their photos make: each word, then its share of the opening's photos. */
const OPENING = ((all) => {
  const groups = GELATO_IS.length;
  const food = GELATO_IS.findIndex((line) => line.word === "food");
  return GELATO_IS.map((_, g) => [...all.filter((_, i) => i % groups === g), ...(g === food ? POOL.filter(isBlackberry) : [])]);
})(DEALT[0] ?? []);

export default async function HomePage({ searchParams }: { searchParams: Promise<{ hero?: string }> }) {
  // To compare (2026-12-15): ?hero=tile puts the video in the pile, as its first tile, instead of behind GELATO.
  const tile = (await searchParams).hero === "tile";
  const [settings, flavors] = await Promise.all([getSiteSettings(), getAllFlavors()]);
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

  // Everything after GELATO, in reading order: the pile deals it across the columns.
  const opening: PileItem[] = [
    ...(tile ? [videoTile("/video/gelato.mp4", "/video/gelato.jpg")] : []),
    ...GELATO_IS.flatMap((line, i) => [wordTile(line.word, line.note), ...photos(OPENING[i])]),
    bigPartTile("who", settings.chefName.split(" ")[0], ABOUT_WHO),
    ...photos(RAIN.me),
  ];
  const argentina: PileItem[] = [
    bigPartTile("argentina", "Helado", ABOUT_ARGENTINA),
    ...photos(RAIN.argentina),
  ];
  const closing: PileItem[] = [
    bigPartTile("why", "No shelves", ABOUT_WHY),
    ...photos(RAIN.people),
    ...photos(RAIN.next),
  ];

  // The page ends on a scoop of Blackberry: its own cut-out, from its recipe page.
  const lastScoop = flavorCutout("blackberry-gelato");

  return (
    <div className="overflow-x-clip">
      {/* The site opens on the word GELATO over the whole screen of gelato being made: the only thing on the page that big. */}
      <h1 className="sr-only">Gelato</h1>
      {tile ? <FullWord text="Gelato!" /> : <FullWord text="Gelato!" video="/video/gelato.mp4" poster="/video/gelato.jpg" />}

      {/* Then everything else falls into place: words, photos and the parts about me, never touching. A breath after the video first. */}
      <div className={tile ? undefined : "mt-[10vw] md:mt-[6vw]"}>
        <Pile items={opening} />
      </div>

      {/* The origin: one sideways ride, the huge line about Villa Adelina pulling the timeline in after it, on the same line. */}
      <div className="night relative z-20 mt-[12vw]" data-header-tone="light">
        <Timeline line="It all started in Villa Adelina" stops={STOPS} />
      </div>

      <div className="mt-[12vw]">
        <Pile items={argentina} />
      </div>

      {/* Every flavor so far, sliding sideways as you scroll down. */}
      <GalleryScene
        title="Everything I’ve churned so far."
        items={flavors.map((flavor) => ({
          label: flavor.name,
          src: flavorMedia(flavor.slug)[0]?.src ?? flavor.heroImageUrl,
          caption: flavor.name,
          href: `/flavors/${flavor.slug}`,
        }))}
      />

      <div className="mt-[12vw]">
        <Pile items={closing} />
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
