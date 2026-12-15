import Link from "next/link";
import { Rain } from "@/components/mood/Rain";
import { Sticker } from "@/components/lore/Sticker";
import { getSiteSettings } from "@/lib/sanity/queries";
import { allTopics, cutoutsOf, Deck, photosOf } from "@/lib/figma-photos";

/** The rain mixes everything in the Figma Assets page: the "vibe" section first, then every story. */
const TOPICS = ["vibe", ...allTopics().filter((t) => t !== "vibe" && t !== "pints")];
const PHOTOS = photosOf(...TOPICS);
const CUTOUTS = cutoutsOf(...TOPICS, "pints");

/**
 * The home page is the manifesto. No stories, no path to follow: one long
 * rain of photos, fruit, polaroids and scoops, and a few lines that hold
 * still while it all falls past. Visit only this page and you should still
 * know what Adelina feels like.
 */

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

const CAPTIONS = [
  "Friendsgiving, 5th floor",
  "Juliana's table",
  "Behind the stand",
  "Ridgewood, Aug 15",
  "Pride, a toast",
  "Grandpa's tree",
  "Your table?",
];

const LINE = "max-w-[14ch] text-balance text-display leading-[0.86]";

export default async function HomePage() {
  const settings = await getSiteSettings();
  // One deck for the whole page: every fruit falls once before any falls again.
  const deck = new Deck(CUTOUTS);

  return (
    <div className="overflow-x-clip">
      <div className="relative">
        <Rain photos={PHOTOS} deck={deck} seed={7} rows={3} labels={LABELS} captions={CAPTIONS}>
          <h1 className={LINE}>{settings.homepageTagline}</h1>
          {settings.homepageSubline && <p className="mx-auto mt-6 max-w-[30ch] text-body">{settings.homepageSubline}</p>}
        </Rain>
        <Sticker href="/book" label="Gelato for your event" rotate={12} className="right-[5%] top-[60svh] z-40 w-[8rem] md:top-[30svh] md:w-[10rem]" />
      </div>

      <Rain photos={PHOTOS} deck={deck} seed={21} labels={LABELS} captions={CAPTIONS}>
        <h2 className={LINE}>A scoop takes you back to being a kid.</h2>
      </Rain>

      <Rain photos={PHOTOS} deck={deck} seed={42} labels={LABELS} captions={CAPTIONS}>
        <h2 className={LINE}>It melts, so you share it now.</h2>
      </Rain>

      <Rain photos={PHOTOS} deck={deck} seed={99} labels={LABELS} captions={CAPTIONS}>
        <h2 className={LINE}>Strangers at one table. A spoon each.</h2>
      </Rain>

      <Rain photos={PHOTOS} deck={deck} seed={137} rows={3} labels={LABELS} captions={CAPTIONS}>
        <h2 className={LINE}>Made in small batches, for people, not shelves.</h2>
      </Rain>

      <Rain photos={PHOTOS} deck={deck} seed={256} rows={3} labels={LABELS} captions={CAPTIONS}>
        <h2 className={LINE}>The next scoop could be yours.</h2>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/book"
            className="bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:bg-cherry"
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
        <Link href="/stories" className="mt-8 inline-block text-small uppercase tracking-[0.02em] underline underline-offset-4 hover:text-cherry">
          Or read the stories &rarr;
        </Link>
      </Rain>

    </div>
  );
}
