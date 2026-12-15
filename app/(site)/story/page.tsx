import type { Metadata } from "next";
import Link from "next/link";
import { FlavorList } from "@/components/FlavorList";
import { MoodBoard } from "@/components/mood/MoodBoard";
import { GalleryScene, SplitScene, WordsScene, ZoomScene } from "@/components/mood/Scenes";
import { fillBoard, heroBoard } from "@/lib/mood";
import { cutoutsOrVibe, Picker, photosOf, ratioOf } from "@/lib/figma-photos";
import { STORY_LORE } from "@/lib/lore";
import { storyWhen } from "@/lib/story-theme";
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
    <div className="mt-6 max-w-[38ch] border border-dashed border-content/30 p-6 text-small text-content-dim">
      {hint} Add it to <code>{name}</code> in <code>app/(site)/story/page.tsx</code>. This box only shows in development.
    </div>
  );
}

/**
 * About opens with a welcome, then tells it in order: who I am, the town the
 * name comes from, the gelato culture of Argentina, and why I do this. Then
 * what I make (every flavor so far, A to Z). A scroll journey like the rest of the
 * site, with the full flavor list as the reason to come back.
 */
export default async function AboutPage() {
  const [settings, stories, flavors] = await Promise.all([getSiteSettings(), getAllStories(), getAllFlavors()]);

  // Photos from the "me" and "kitchen" sections in Figma, handed out top to bottom.
  const me = new Picker(photosOf("me", "kitchen"));
  const split = (labels: string[]) => {
    const assets = labels.map((_, i) => me.take(["4/5", "1/1", "3/4"][i % 3]));
    const keep = me.active ? labels.map((_, i) => i).filter((i) => assets[i]) : labels.map((_, i) => i);
    return { labels: keep.map((i) => labels[i]), assets: keep.map((i) => assets[i]) };
  };
  const lemonTree = new Picker(photosOf("el-limonero")).take("16/9", "wide")?.src;

  return (
    <div className="overflow-x-clip">
      <div className="pt-28">
        <MoodBoard
          board={fillBoard(heroBoard(
            "Welcome to Adelina.",
            ABOUT_WELCOME || undefined,
            ["Me, in the kitchen", "The machine", "Grandpa’s lemon tree", "A first scoop"],
            ["lemon", "lemon-slice", "spoon", "cherry"],
            { kicker: "About", accent: "var(--color-limon)", cta: "Jump to the flavors", href: "#what-i-make" },
          ), me, cutoutsOrVibe("me", "kitchen"))}
        />
      </div>

      {ABOUT_WELCOME === "" && (
        <div className="px-5 sm:px-8">
          <Slot name="ABOUT_WELCOME" hint="A line or two under “Welcome to Adelina.”" />
        </div>
      )}

      {/* Who I am: words fixed on the left, photos of me passing on the right */}
      <div className="mt-32 md:mt-48">
        <SplitScene
          kicker="Who I am"
          title={`Hi, I’m ${settings.chefName.split(" ")[0]}.`}
          body={ABOUT_WHO}
          {...split(["Me, portrait", "Me, churning", "Me, at a party"])}
        >
          {ABOUT_WHO.length === 0 && <Slot name="ABOUT_WHO" hint="A short bio: who you are, where you’re from, how gelato started." />}
        </SplitScene>
      </div>

      {/* The town the name comes from */}
      <div className="mt-32 md:mt-48">
        <SplitScene
          kicker="The town"
          title="Villa Adelina, Buenos Aires."
          body={ABOUT_TOWN}
          {...split(["The street", "The quinta", "Summer in the town"])}
          flip
        >
          {ABOUT_TOWN.length === 0 && <Slot name="ABOUT_TOWN" hint="Villa Adelina: the town, the quinta, why the gelato carries its name." />}
        </SplitScene>
      </div>

      <ZoomScene kicker="Where it started" label="The lemon tree in Villa Adelina" title="It started with a lemon tree." src={lemonTree} />

      {/* Gelato culture in Argentina */}
      <div className="mt-32 md:mt-48">
        <SplitScene
          kicker="Gelato in Argentina"
          title="Helado, Argentine style."
          body={ABOUT_ARGENTINA}
          {...split(["A heladería on a Sunday", "Dulce de leche", "A kilo to share"])}
        >
          {ABOUT_ARGENTINA.length === 0 && (
            <Slot name="ABOUT_ARGENTINA" hint="The gelato culture you grew up with: the heladerías, the flavors, how it's shared." />
          )}
        </SplitScene>
      </div>

      {/* Why I do this */}
      <div className="mt-32 md:mt-48">
        <SplitScene kicker="Why I do this" title="Gelato is the excuse." body={ABOUT_WHY} {...split(["A long table", "Two spoons, one cup", "The last spoonful"])} flip>
          {ABOUT_WHY.length === 0 && <Slot name="ABOUT_WHY" hint="Why you make gelato: the punctum, being a kid again, bringing people together." />}
        </SplitScene>
      </div>

      <WordsScene text="Every flavor starts with a person, a place, or a Tuesday in my kitchen." />

      {/* What I make: the full flavor list */}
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

      <div className="mt-32 md:mt-48">
        <GalleryScene
          kicker="Where they went"
          title="The stories so far."
          items={stories.map((story) => {
            const main = new Picker(photosOf(story.slug)).first();
            return {
            src: main?.src,
            ratio: main ? ratioOf(main) : undefined,
            label: STORY_LORE[story.slug]?.find((i) => i.caption)?.caption ?? story.place ?? "The table",
            caption: `${storyWhen(story)} · ${story.title}`,
            href: `/stories/${story.slug}`,
            };
          })}
        />
      </div>

      <section className="pt-32 pb-20 px-5 text-center sm:px-8">
        <h2 className="mx-auto max-w-[14ch] text-balance text-display leading-[0.86]">Have a moment worth a scoop?</h2>
        <Link
          href="/book"
          className="mt-10 inline-block bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:bg-cherry"
        >
          Plan your gelato
        </Link>
      </section>
    </div>
  );
}
