import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { StoryScatter } from "@/components/mood/StoryScatter";
import { cutoutsForStory, flavorCutout, fruitOnCircle, flavorMedia, isHeavy, ratioOf } from "@/lib/figma-photos";
import { gelatoColor } from "@/lib/flavor-tone";
import { getAllFlavors } from "@/lib/sanity/queries";
import { WordChain } from "@/components/mood/WordChain";

export const metadata: Metadata = pageMetadata({
  title: "Flavors",
  description: "Every gelato and sorbet Adelina has made so far.",
  path: "/flavors",
  imageAlt: "Every gelato and sorbet Adelina has made so far",
});

/**
 * Every flavor so far, as a loose masonry like the Stories page: each its
 * photo in its own shape (or a block of its gelato color, with its cut-out on
 * it), the name and whether it's a classic or an experiment under it.
 * In the order set on each recipe in Notion (Recipes → Order).
 */
export default async function FlavorsPage() {
  const flavors = await getAllFlavors();

  return (
    <div className="overflow-x-clip">
      {/* The title as a chain, sliding as you scroll, like the home's words; the intro under it at body size. */}
      <header className="pt-36 pb-[10vw] md:pt-44">
        <WordChain word="Flavors" as="h1" />
        <p className="mx-auto mt-8 max-w-[34ch] px-6 text-center text-body sm:px-10 md:mt-[3vw]">
          Everything I’ve churned so far. Some started at a party, some in my kitchen on a Tuesday. If one catches your eye, it can be at your table.
        </p>
      </header>

      <div className="pb-[16vw]">
        <h2 className="sr-only">Every flavor</h2>
        <StoryScatter
          round
          stories={flavors.map((flavor) => {
            const text = `${flavor.name} ${flavor.shortDescription}`;
            const fruit = cutoutsForStory("", text).find((c) => !c.tags.includes("many")) ?? cutoutsForStory("", text)[0];
            return {
              href: `/flavors/${flavor.slug}`,
              title: flavor.name,
              // The first photo in the "Website" section of its recipe page in Notion.
              // A flavor's own cut-out takes its card over any photo; the photos stay on its page.
              src: flavorCutout(flavor.slug) ? undefined : (flavorMedia(flavor.slug)[0]?.src ?? flavor.heroImageUrl),
              ratio: flavorMedia(flavor.slug)[0] ? ratioOf(flavorMedia(flavor.slug)[0]) : undefined,
              focus: flavorMedia(flavor.slug)[0]?.focus,
              color: gelatoColor(flavor.slug),
              cutout: flavorCutout(flavor.slug)?.src,
              heavy: isHeavy(flavorCutout(flavor.slug)?.src ?? fruit?.src),
              fruit: fruit ? fruitOnCircle(fruit, cutoutsForStory("", text)) : undefined,
            };
          })}
        />
      </div>

      <section className="px-5 pb-24 text-center sm:px-8">
        <h2 className="mx-auto max-w-[14ch] text-balance text-display leading-[0.86]">Have a moment worth a scoop?</h2>
        <Link
          href="/book"
          className="mt-10 inline-block bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:opacity-80"
        >
          Plan your gelato
        </Link>
      </section>
    </div>
  );
}

