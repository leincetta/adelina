import Link from "next/link";
import type { ReactNode } from "react";
import { Rain } from "@/components/mood/Rain";
import { GalleryScene, WordsScene } from "@/components/mood/Scenes";
import { getAllFlavors, getSiteSettings } from "@/lib/sanity/queries";
import { allTopics, cutoutsOf, dealPageMedia, Deck, flavorMedia, photosOf } from "@/lib/figma-photos";

/** The rain mixes everything in the Figma Assets page: the "vibe" section first, then every story. */
const TOPICS = ["vibe", ...allTopics().filter((t) => t !== "vibe" && t !== "pints")];
// The home's own photos and videos, from the Homepage page in Notion, one
// section per heading there (the five lines, the four parts about me, the last
// line); until it has some, the stories' photos. Each rain gets its own, so
// none shows twice on the page.
const HANDS = dealPageMedia("home", 10, photosOf(...TOPICS));
const PHOTOS = HANDS.flat();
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
// DRAFTS from Leandro's notes, for him to edit: nothing here is final.
const ABOUT_WHO: string[] = [
  "I’m from Argentina, and I’m a graphic designer. For many years I designed at Google, here in New York.",
  "Then I took a master class with Morgan Morano, the gelato chef, and something clicked. I wanted to make things with my hands again, things you can share across a table.",
  "So now I make gelato, in small batches, in Brooklyn.",
];
const ABOUT_TOWN: string[] = [
  "I was born and raised in Villa Adelina, a small town just outside Buenos Aires. It grew around a train station that opened in 1909.",
  "The station was named after a girl. Her name was Adelina Munro Drysdale, and her grandfather, Duncan Munro, ran the railway. He named the stop for her, and the town that grew around it kept her name.",
  "A whole town named after a granddaughter. I can’t think of anything more joyful, so I borrowed it.",
  "My grandfather Marci lived there too. Behind his house was his quinta, with a lemon tree. Every summer we picked the lemons together and turned them into sorbet. When I zest a lemon now, I’m a kid again, standing next to him.",
];
const ABOUT_ARGENTINA: string[] = [
  "In Argentina, helado isn’t a treat you have once in a while. It’s a habit.",
  "Italian families brought it over generations ago, and it stayed. Every neighborhood has its heladería, open late. After dinner someone says “¿pedimos helado?”, and a kilo arrives at the door, packed with dulce de leche, chocolate and lemon, for everyone to dig into.",
  "That’s where I learned what gelato is for: sitting around a table, passing the spoon.",
];
const ABOUT_WHY: string[] = [
  "What moves me is people. The table, the conversation, the joy that shows up when something cold and sweet lands in the middle of it.",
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
function Part({ kicker, title, body, children }: { kicker: string; title: string; body: string[]; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[38ch] text-left">
      <p className="text-small uppercase tracking-[0.02em] text-content-dim">{kicker}</p>
      <h2 className="mt-3 text-balance text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.88]">{title}</h2>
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
      <div className="relative">
        <Rain photos={HANDS[0]} placeholders={!PHOTOS.length} deck={deck} seed={7} rows={3} lane={LANE} labels={LABELS}>
          <h1 className={LINE}>{settings.homepageTagline}</h1>
          {settings.homepageSubline && <p className="mx-auto mt-6 max-w-[30ch] text-body">{settings.homepageSubline}</p>}
        </Rain>
      </div>

      <Rain photos={HANDS[1]} placeholders={!PHOTOS.length} deck={deck} seed={21} lane={LANE} labels={LABELS}>
        <h2 className={LINE}>A scoop takes you back to being a kid.</h2>
      </Rain>

      <Rain photos={HANDS[2]} placeholders={!PHOTOS.length} deck={deck} seed={42} lane={LANE} labels={LABELS}>
        <h2 className={LINE}>It melts, so you share it now.</h2>
      </Rain>

      <Rain photos={HANDS[3]} placeholders={!PHOTOS.length} deck={deck} seed={99} lane={LANE} labels={LABELS}>
        <h2 className={LINE}>Strangers at one table. A spoon each.</h2>
      </Rain>

      {/* A break from the rain: the promise, lit up word by word. */}
      <WordsScene kicker="What’s in the cup" text="Not candy. If it’s strawberry, you taste the strawberry first." />

      <Rain photos={HANDS[4]} placeholders={!PHOTOS.length} deck={deck} seed={137} rows={3} lane={LANE} labels={LABELS}>
        <h2 className={LINE}>Made in small batches, for people, not shelves.</h2>
      </Rain>

      <Rain photos={HANDS[5]} placeholders={!PHOTOS.length} deck={deck} seed={31} rows={2} lane={LANE} labels={LABELS}>
        <Part kicker="Who I am" title={`Hi, I’m ${settings.chefName.split(" ")[0]}.`} body={ABOUT_WHO}>
          {ABOUT_WHO.length === 0 && <Slot name="ABOUT_WHO" hint="A short bio: who you are, where you’re from, how gelato started." />}
        </Part>
      </Rain>

      <Rain photos={HANDS[6]} placeholders={!PHOTOS.length} deck={deck} seed={57} rows={2} lane={LANE} labels={LABELS}>
        <Part kicker="The town" title="Villa Adelina, Buenos Aires." body={ABOUT_TOWN}>
          {ABOUT_TOWN.length === 0 && <Slot name="ABOUT_TOWN" hint="Villa Adelina: the town, the quinta, why the gelato carries its name." />}
        </Part>
      </Rain>

      <Rain photos={HANDS[7]} placeholders={!PHOTOS.length} deck={deck} seed={83} rows={2} lane={LANE} labels={LABELS}>
        <Part kicker="Gelato in Argentina" title="Helado, Argentine style." body={ABOUT_ARGENTINA}>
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

      <Rain photos={HANDS[8]} placeholders={!PHOTOS.length} deck={deck} seed={109} rows={2} lane={LANE} labels={LABELS}>
        <Part kicker="Why I do this" title="People, not shelves." body={ABOUT_WHY}>
          {ABOUT_WHY.length === 0 && <Slot name="ABOUT_WHY" hint="Why you make gelato: being a kid again, bringing people together." />}
        </Part>
      </Rain>

      <Rain photos={HANDS[9]} placeholders={!PHOTOS.length} deck={deck} seed={256} rows={3} lane={LANE} labels={LABELS}>
        <h2 className={LINE}>The next scoop could be yours.</h2>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/book"
            className="bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:opacity-80"
          >
            Plan your gelato
          </Link>
          <Link
            href="/shop"
            className="border border-tinta bg-surface px-8 py-4 text-small uppercase tracking-[0.02em] transition-colors hover:bg-tinta hover:text-crema"
          >
            Get a pint
          </Link>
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
