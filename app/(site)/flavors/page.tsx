import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Rain } from "@/components/mood/Rain";
import { StoryScatter } from "@/components/mood/StoryScatter";
import { cutoutsForStory, cutoutsOf, cutoutWidth, Deck, flavorMedia } from "@/lib/figma-photos";
import { gelatoColor } from "@/lib/flavor-tone";
import { getAllFlavors } from "@/lib/sanity/queries";

export const metadata: Metadata = pageMetadata({
  title: "Flavors",
  description: "Every gelato and sorbet Adelina has made so far.",
  path: "/flavors",
  imageAlt: "Every gelato and sorbet Adelina has made so far",
});

/**
 * Every flavor so far, as prints scattered on a table like the Stories page:
 * different sizes, a little tilted, each with the flavor's own fruit tucked on
 * a corner. On each, the name and whether it's a classic or an experiment.
 * In the order set on each recipe in Notion (Recipes → Order).
 */
export default async function FlavorsPage() {
  const flavors = await getAllFlavors();

  return (
    <div className="overflow-x-clip">
      <Rain deck={new Deck(cutoutsOf("vibe"))} drawn={false} placeholders={false} labels={[]} seed={12} rows={1}>
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">Flavors</p>
        <h1 className="mx-auto mt-4 max-w-[14ch] text-balance text-display leading-[0.86]">Everything I’ve churned so far.</h1>
        <p className="mx-auto mt-6 max-w-[34ch] text-body">
          Some started at a party. Some started in my kitchen on a Tuesday. If one catches your eye, it can be at your table.
        </p>
      </Rain>

      <div className="pb-[16vw]">
        <h2 className="sr-only">Every flavor</h2>
        <StoryScatter
          stories={flavors.map((flavor) => {
            const text = `${flavor.name} ${flavor.shortDescription}`;
            const fruit = cutoutsForStory("", text).find((c) => !c.tags.includes("many")) ?? cutoutsForStory("", text)[0];
            return {
              href: `/flavors/${flavor.slug}`,
              title: flavor.name,
              date: flavor.category === "experimental" ? "Experimental" : "Classic",
              // The first photo in the "Website" section of its recipe page in Notion.
              src: flavorMedia(flavor.slug)[0]?.src ?? flavor.heroImageUrl,
              color: gelatoColor(flavor.slug),
              fruit: fruit ? { src: fruit.src, width: cutoutWidth(fruit) ?? "6rem" } : undefined,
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
