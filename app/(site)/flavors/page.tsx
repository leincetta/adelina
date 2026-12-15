import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Rain } from "@/components/mood/Rain";
import { StoryScatter } from "@/components/mood/StoryScatter";
import { cutoutsForStory, cutoutsOf, cutoutWidth, Deck, flavorMedia } from "@/lib/figma-photos";
import { storyWhen } from "@/lib/story-theme";
import { getAllFlavors, getAllStories } from "@/lib/sanity/queries";
import type { Story } from "@/lib/types";

export const metadata: Metadata = pageMetadata({
  title: "Flavors",
  description: "Every gelato and sorbet Adelina has made so far, and the stories they were made for.",
  path: "/flavors",
  imageAlt: "Every gelato and sorbet Adelina has made so far",
});

/**
 * Every flavor so far, as prints scattered on a table like the Stories page:
 * different sizes, a little tilted, each with the flavor's own fruit tucked on
 * a corner. On each, the name and where it first showed up (a story, or my
 * kitchen). Newest story first; kitchen experiments at the end.
 */
export default async function FlavorsPage() {
  const [flavors, stories] = await Promise.all([getAllFlavors(), getAllStories()]);

  // The first story each flavor showed up in.
  const firstStory = new Map<string, Story>();
  for (const story of [...stories].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const { flavor } of story.flavors) if (!firstStory.has(flavor.slug)) firstStory.set(flavor.slug, story);
  }
  const sorted = [...flavors].sort((a, b) => {
    const sa = firstStory.get(a.slug)?.date ?? "";
    const sb = firstStory.get(b.slug)?.date ?? "";
    return sb.localeCompare(sa) || a.name.localeCompare(b.name, "en", { sensitivity: "base" });
  });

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
          stories={sorted.map((flavor) => {
            const story = firstStory.get(flavor.slug);
            const text = `${flavor.name} ${flavor.shortDescription}`;
            const fruit = cutoutsForStory("", text).find((c) => !c.tags.includes("many")) ?? cutoutsForStory("", text)[0];
            return {
              href: `/flavors/${flavor.slug}`,
              title: flavor.name,
              // When it was first made, like a story's date; kitchen experiments say so.
              date: story ? storyWhen(story) : "From my kitchen",
              // The first photo on its "Website" sub-page in Notion.
              src: flavorMedia(flavor.slug)[0]?.src ?? flavor.heroImageUrl,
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
