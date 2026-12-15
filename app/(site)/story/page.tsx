import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { FlavorList } from "@/components/FlavorList";
import { Rain } from "@/components/mood/Rain";
import { cutoutsOf, Deck, photosOf } from "@/lib/figma-photos";
import { getAllFlavors, getAllStories, getSiteSettings } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "About",
  description:
    "Who makes Adelina, why, and every gelato and sorbet made so far. Small-batch gelato from Brooklyn.",
};

/**
 * Leandro's own words, in the order the page tells them: a welcome, who I am,
 * the town, gelato in Argentina, and why I do this. One string per paragraph.
 * Empty until he writes them; in development a marked box shows where each goes.
 */
const ABOUT_WELCOME = "";
const ABOUT_WHO: string[] = [];
const ABOUT_TOWN: string[] = [];
const ABOUT_ARGENTINA: string[] = [];
const ABOUT_WHY: string[] = [];

function Slot({ name, hint }: { name: string; hint: string }) {
  if (process.env.NODE_ENV !== "development") return null;
  return (
    <div className="mt-6 border border-dashed border-content/30 p-6 text-small text-content-dim">
      {hint} Add it to <code>{name}</code> in <code>app/(site)/story/page.tsx</code>. This box only shows in development.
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

/** The clear lane down the middle of each part: the words sit here, the photos and fruit drift on both sides. */
const LANE: [number, number] = [27, 73];

/**
 * About, at a medium dose of the home: it opens with a welcome in the full
 * rain, then tells it in order (who I am, the town the name comes from, the
 * gelato culture of Argentina, why I do this), each part held still in a clear
 * lane while photos and fruit drift past on both sides. Then what I make
 * (every flavor so far, A to Z), straight and easy to read.
 */
export default async function AboutPage() {
  const [settings, stories, flavors] = await Promise.all([getSiteSettings(), getAllStories(), getAllFlavors()]);

  // One deck of fruit for the whole page, so a fruit doesn't fall twice before the others have.
  const deck = new Deck(cutoutsOf("vibe"));
  const me = photosOf("me", "kitchen");
  const rain = { deck, drawn: false, captions: ["Brooklyn", "Villa Adelina", "The kitchen", "A first scoop"] };

  return (
    <div className="overflow-x-clip">
      <Rain {...rain} seed={5} rows={3} behind photos={me} labels={["Me, in the kitchen", "The machine", "A first scoop", "Grandpa’s lemon tree"]}>
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">About</p>
        <h1 className="mx-auto mt-4 max-w-[14ch] text-balance text-display leading-[0.86]">Welcome to Adelina.</h1>
        {ABOUT_WELCOME && <p className="mx-auto mt-6 max-w-[34ch] text-body">{ABOUT_WELCOME}</p>}
        {!ABOUT_WELCOME && (
          <div className="mx-auto max-w-[38ch] text-left">
            <Slot name="ABOUT_WELCOME" hint="A line or two under “Welcome to Adelina.”" />
          </div>
        )}
        <Link href="#what-i-make" className="mt-8 inline-block text-small uppercase tracking-[0.02em] underline underline-offset-4 hover:text-cherry">
          Jump to the flavors &darr;
        </Link>
      </Rain>

      <Rain {...rain} seed={31} rows={2} lane={LANE} photos={me} labels={["Me, portrait", "Me, churning", "Me, at a party"]}>
        <Part kicker="Who I am" title={`Hi, I’m ${settings.chefName.split(" ")[0]}.`} body={ABOUT_WHO}>
          {ABOUT_WHO.length === 0 && <Slot name="ABOUT_WHO" hint="A short bio: who you are, where you’re from, how gelato started." />}
        </Part>
      </Rain>

      <Rain
        {...rain}
        seed={57}
        rows={2}
        lane={LANE}
        photos={photosOf("el-limonero", "me")}
        labels={["The street", "The quinta", "Grandpa’s lemon tree", "Summer in the town"]}
      >
        <Part kicker="The town" title="Villa Adelina, Buenos Aires." body={ABOUT_TOWN}>
          {ABOUT_TOWN.length === 0 && <Slot name="ABOUT_TOWN" hint="Villa Adelina: the town, the quinta, why the gelato carries its name." />}
        </Part>
      </Rain>

      <Rain
        {...rain}
        seed={83}
        rows={2}
        lane={LANE}
        photos={photosOf("kitchen", "me")}
        labels={["A heladería on a Sunday", "Dulce de leche", "A kilo to share", "The cone"]}
      >
        <Part kicker="Gelato in Argentina" title="Helado, Argentine style." body={ABOUT_ARGENTINA}>
          {ABOUT_ARGENTINA.length === 0 && (
            <Slot name="ABOUT_ARGENTINA" hint="The gelato culture you grew up with: the heladerías, the flavors, how it's shared." />
          )}
        </Part>
      </Rain>

      <Rain {...rain} seed={109} rows={2} lane={LANE} photos={me} labels={["A long table", "Two spoons, one cup", "The last spoonful"]}>
        <Part kicker="Why I do this" title="Gelato is the excuse." body={ABOUT_WHY}>
          {ABOUT_WHY.length === 0 && <Slot name="ABOUT_WHY" hint="Why you make gelato: the punctum, being a kid again, bringing people together." />}
        </Part>
      </Rain>

      {/* What I make: the full flavor list, straight and still, because it's for reading. */}
      <section id="what-i-make" className="scroll-mt-24 px-5 pt-16 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="text-small uppercase tracking-[0.02em] text-content-dim">What I make</p>
          <h2 className="mt-3 text-balance text-display leading-[0.86]">Everything I’ve churned so far.</h2>
          <p className="mt-6 max-w-xl text-body">
            Some started at a party. Some started in my kitchen on a Tuesday. If one catches your eye, it can be at your table.
          </p>
          <FlavorList flavors={flavors} stories={stories} />
        </div>
      </section>

      <Rain {...rain} seed={151} rows={2} photos={me} labels={["A long table", "A toast", "Your table?"]}>
        <h2 className="mx-auto max-w-[14ch] text-balance text-display leading-[0.86]">Have a moment worth a scoop?</h2>
        <Link
          href="/book"
          className="mt-10 inline-block bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:bg-cherry"
        >
          Plan your gelato
        </Link>
      </Rain>
    </div>
  );
}
