import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import type { ReactNode } from "react";
import { Timeline, type TimelineStop } from "@/components/mood/Timeline";
import { WhereMap } from "@/components/mood/WhereMap";
import { NameZoom } from "@/components/mood/NameZoom";
import { PhonePhotos, Rain } from "@/components/mood/Rain";
import { GelatoIs, type GelatoLine } from "@/components/mood/GelatoIs";
import { GalleryScene } from "@/components/mood/Scenes";
import { getAllFlavors, getSiteSettings } from "@/lib/sanity/queries";
import { allTopics, cutoutsOf, dealByWeight, dealPageMedia, Deck, flavorMedia, pageMediaAt, photosOf } from "@/lib/figma-photos";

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
const TOWN = pageMediaAt("home", BACKGROUND)[0];
const PHOTOS = [...POOL, ...OF_ME, ...OF_PEOPLE];
const CUTOUTS = cutoutsOf(...TOPICS, "pints");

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
    word: "joy.",
    note: "Think of the last time someone handed you a cone. You were smiling before the first bite. That face is what I’m after.",
  },
  {
    word: "memories.",
    note: "One spoonful and you’re eight years old again, on a summer night, with the people who raised you. Everyone has a flavor that takes them somewhere.",
  },
  {
    word: "now.",
    note: "It melts. You can’t keep it for later or leave it on a shelf. You eat it now, with whoever’s there, and I love that it makes you stop for a minute.",
  },
  {
    word: "people.",
    note: "Put a tub in the middle of a table and watch. Spoons come out, people lean in, strangers start talking. The gelato is gone in ten minutes; the conversation isn’t.",
  },
  {
    word: "food.",
    note: "Not candy. If it’s lemon, it should taste like a lemon. Fruit first, real milk, only the sugar it needs. Something I’d make for my own family.",
  },
  {
    word: "home.",
    note: "That’s why I’m not opening a shop. A shop waits for you to come in. I’d rather come to you: your kitchen, your birthday, your Sunday lunch. I bring the gelato, and we make the story together.",
  },
];

/** Screens each GELATO word lasts: keep in step with BLOCK in GelatoIs (a client file, so its values can't be imported here). */
const SCREENS_PER_WORD = 1.6;
/** Rows for a rain beside a lane: about one and a half photos a row, never fewer than `least`. */
const rowsFor = (photos: unknown[], least = 2) => Math.max(least, Math.ceil(photos.length / 1.5));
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
const DEALT = dealByWeight(POOL, TAKERS.map((t) => t.screens));
/** The opening's photos for phones: a few after GELATO and after each word. */
const PHONE_OPENING = ((all) => {
  const groups = GELATO_IS.length + 1;
  return Array.from({ length: groups }, (_, g) => all.filter((_, i) => i % groups === g));
})(DEALT[0] ?? []);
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

function Slot({ name, hint }: { name: string; hint: string }) {
  if (process.env.NODE_ENV !== "development") return null;
  return (
    <div className="mt-6 border border-dashed border-content/30 p-6 text-small text-content-dim">
      {hint} Add it to <code>{name}</code> in <code>app/(site)/page.tsx</code>. This box only shows in development.
    </div>
  );
}

/** Kicker, heading and paragraphs, held still in the rain's clear lane: on the cream, no box. */
function Part({ kicker, title, body, tilt = -4, children }: { kicker: string; title: string; body: string[]; tilt?: number; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[38ch] text-left">
      <p className="text-small uppercase tracking-[0.02em] text-content-dim">{kicker}</p>
      {/* Tilted a little, as the titles on Stories and Flavors are; the paragraphs stay straight to read. */}
      <h2 className="mt-3 origin-left text-balance text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.88]" style={{ transform: `rotate(${tilt}deg)` }}>
        {title}
      </h2>
      {body.map((p, i) => (
        <p key={i} className="mt-5 text-body">
          {p}
        </p>
      ))}
      {children}
    </div>
  );
}

/** The clear lane down the middle of every part of the page: the words sit here, the photos and fruit drift on both sides, so nothing ever passes over or behind text. */
const LANE: [number, number] = [27, 73];

const LABELS = [
  "Two spoons, one cup",
  "Someone mid-laugh",
  "A cone, melting",
  "Hands passing a pint",
  "A stoop at dusk",
  "A kid with a scoop",
  "A long table",
  "The first bite",
  "Pints on ice",
  "A toast",
  "The lemon tree",
  "Sticky fingers",
  "Strangers, talking",
  "The last spoonful",
];

// From a tablet up, each line keeps inside the lane (44vw of its 46): the photos fall only beside it.
const LINE = "max-w-[14ch] md:max-w-[44vw] text-balance text-display leading-[0.86]";

export default async function HomePage() {
  const [settings, flavors] = await Promise.all([getSiteSettings(), getAllFlavors()]);
  // One deck for the whole page: every fruit falls once before any falls again.
  const deck = new Deck(CUTOUTS);

  return (
    <div className="overflow-x-clip">
      {/* The site opens on the word GELATO and nothing before it. */}
      <h1 className="sr-only">Gelato</h1>
      {/* GELATO as wide as the screen, then one big word after another, each
          pushed off the top by the next as you scroll, with the photos falling
          down the sides the whole way: the middle stays clear, so every word
          and its paragraph can breathe. */}
      <Rain photos={RAIN.gelato} placeholders={!PHOTOS.length} deck={deck} seed={7} rows={rowsFor(RAIN.gelato)} lane={LANE} labels={LABELS} extraFruit={1.5} flow phonePhotos={false}>
        {/* On a phone, the opening's photos come a few at a time between the words. */}
        <GelatoIs lines={GELATO_IS} between={PHONE_OPENING.map((group, i) => <PhonePhotos key={i} photos={group} seed={7 + i} />)} />
      </Rain>

      {/* Pictures of me, if Notion has them; until then its share of the rest. */}
      <Rain
        photos={RAIN.me}
        placeholders={!PHOTOS.length}
        deck={deck}
        seed={31}
        rows={rowsFor(RAIN.me)}
        lane={LANE}
        labels={LABELS} extraFruit={1.5}
      >
        <Part kicker="Who I am" title={`Hi, I’m ${settings.chefName.split(" ")[0]}.`} body={ABOUT_WHO}>
          {ABOUT_WHO.length === 0 && <Slot name="ABOUT_WHO" hint="A short bio: who you are, where you’re from, how gelato started." />}
        </Part>
      </Rain>

      {/* The origin: the rain stops, the screen zooms through the town's name into
          the town, then a timeline you scroll through sideways, starting with
          where it is in the world; then today's rain comes back. */}
      <div className="night relative z-20" data-header-tone="light">
        {TOWN ? (
          <NameZoom photo={TOWN} kicker="Where the name comes from">
            <Timeline stops={STOPS} />
          </NameZoom>
        ) : (
          <Timeline stops={STOPS} />
        )}
      </div>

      <Rain photos={RAIN.argentina} placeholders={!PHOTOS.length} deck={deck} seed={83} rows={rowsFor(RAIN.argentina)} lane={LANE} labels={LABELS} extraFruit={1.5}>
        <Part kicker="Gelato in Argentina" title="Helado, Argentine style." body={ABOUT_ARGENTINA} tilt={3.5}>
          {ABOUT_ARGENTINA.length === 0 && (
            <Slot name="ABOUT_ARGENTINA" hint="The gelato culture you grew up with: the heladerías, the flavors, how it’s shared." />
          )}
        </Part>
      </Rain>

      {/* Every flavor so far, sliding sideways as you scroll down. */}
      <GalleryScene
        kicker="What I make"
        title="Everything I’ve churned so far."
        items={flavors.map((flavor) => ({
          label: flavor.name,
          src: flavorMedia(flavor.slug)[0]?.src ?? flavor.heroImageUrl,
          caption: flavor.name,
          href: `/flavors/${flavor.slug}`,
        }))}
      />

      {/* People together around the gelato, if Notion has them; until then its share of the rest. */}
      <Rain photos={RAIN.people} placeholders={!PHOTOS.length} deck={deck} seed={109} rows={rowsFor(RAIN.people)} lane={LANE} labels={LABELS} extraFruit={1.5}>
        <Part kicker="Why I do this" title="People, not shelves." body={ABOUT_WHY}>
          {ABOUT_WHY.length === 0 && <Slot name="ABOUT_WHY" hint="Why you make gelato: being a kid again, bringing people together." />}
        </Part>
      </Rain>

      <Rain photos={RAIN.next} placeholders={!PHOTOS.length} deck={deck} seed={256} rows={rowsFor(RAIN.next, 3)} lane={LANE} labels={LABELS} extraFruit={1.5}>
        <h2 className={LINE}>The next scoop could be yours.</h2>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/book"
            className="bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:opacity-80"
          >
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
        <p className="mt-8 flex flex-wrap justify-center gap-x-6 text-small uppercase tracking-[0.02em]">
          <Link href="/stories" className="underline underline-offset-4 hover:opacity-60">
            Read the stories &rarr;
          </Link>
          <Link href="/flavors" className="underline underline-offset-4 hover:opacity-60">
            See the flavors &rarr;
          </Link>
        </p>
      </Rain>

    </div>
  );
}
