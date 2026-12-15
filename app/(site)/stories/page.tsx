import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { StoryScatter } from "@/components/mood/StoryScatter";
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
 * The stories, newest first, as a loose masonry: each its photo in its own
 * shape (or a block of a gelato color), the date and the title under it.
 * Click one to go in.
 */
export default async function StoriesPage() {
  const stories = await getAllStories();

  return (
    <div className="overflow-x-clip pt-28 pb-[16vw] md:pt-32">
      <h1 className="sr-only">Stories</h1>
      <StoryScatter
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
