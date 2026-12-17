import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { StoryIndex } from "@/components/mood/StoryIndex";
import { WordChain } from "@/components/mood/WordChain";
import { cutoutsForStory, fruitOnCircle, Picker, photosOf, ratioOf } from "@/lib/figma-photos";
import { storyFruitText, storyWhen } from "@/lib/story-theme";
import { getAllStories } from "@/lib/sanity/queries";

export const metadata: Metadata = pageMetadata({
  title: "Stories",
  description:
    "People, gatherings and the gelato made for them. Every Adelina batch starts with a story.",
  path: "/stories",
  imageAlt: "Stories from Adelina: people, gatherings and the gelato made for them",
});

/**
 * The stories, newest first, on a modular grid (StoryIndex): square cells,
 * each card a module sized from its photo's shape and weight; the
 * title and date small under it. Click one to go in.
 */
export default async function StoriesPage() {
  const stories = await getAllStories();

  return (
    <div className="overflow-x-clip pt-36 pb-[16vw] md:pt-44">
      {/* The title as a chain, sliding as you scroll, like the home's words. */}
      <div className="mb-[10vw] md:mb-[6vw]">
        <WordChain word="Stories" as="h1" />
      </div>
      <StoryIndex
        stories={stories.map((story) => {
          // One of the story's own fruit, and only a single piece (not a handful of berries).
          const fruit = cutoutsForStory(story.slug, storyFruitText(story)).find((c) => !c.tags.includes("many")) ??
            cutoutsForStory(story.slug, storyFruitText(story))[0];
          const lead = new Picker(photosOf(story.slug)).first();
          return {
            href: `/stories/${story.slug}`,
            title: story.title,
            date: storyWhen(story),
            src: lead?.src,
            ratio: lead ? ratioOf(lead) : undefined,
            focus: lead?.focus,
            fruit: fruit ? fruitOnCircle(fruit, cutoutsForStory(story.slug, storyFruitText(story))) : undefined,
          };
        })}
      />
    </div>
  );
}
