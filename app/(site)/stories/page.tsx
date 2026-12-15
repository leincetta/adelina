import type { Metadata } from "next";
import { MoodBoard } from "@/components/mood/MoodBoard";
import { GalleryScene, WordsScene, ZoomScene } from "@/components/mood/Scenes";
import { fillBoard, heroBoard, storyRow } from "@/lib/mood";
import { cutoutsOf, Deck, Picker, photosOf, ratioOf } from "@/lib/figma-photos";
import { STORY_LORE } from "@/lib/lore";
import { storyWhen } from "@/lib/story-theme";
import { getAllStories } from "@/lib/sanity/queries";

export const metadata: Metadata = {
  title: "Stories",
  description:
    "People, gatherings and the gelato made for them. Every Adelina batch starts with a story.",
};

/** Every story as its own small board: a big photo, the title, the gelato. Newest first. */
export default async function StoriesPage() {
  const stories = await getAllStories();
  const vibe = new Picker(photosOf("vibe", "kitchen"));
  // One deck of the shared fruit for the whole page; a story with its own cut-outs uses those.
  const vibeDeck = new Deck(cutoutsOf("vibe"));
  const row = (story: (typeof stories)[number], i: number) => {
    const own = cutoutsOf(story.slug);
    return fillBoard(storyRow(story, i), new Picker(photosOf(story.slug)), own.length ? new Deck(own) : vibeDeck);
  };

  return (
    <div className="overflow-x-clip">
      <div className="pt-28">
        <MoodBoard
          board={fillBoard(heroBoard(
            "Every batch starts with someone.",
            "A birthday. A dinner. A flavor someone missed. If one of these makes you hungry, I can make it for you too.",
            ["A birthday", "A dinner", "A flavor someone missed", "The kitchen"],
            ["spoon", "lemon-slice", "cherry", "berries"],
            { kicker: "Stories", accent: "var(--color-maracuya)" },
          ), vibe, vibeDeck)}
        />
      </div>

      <WordsScene kicker="Why stories" text="Every flavor here was made for someone. A table, a toast, a party five flights up." />

      {stories.slice(0, 3).map((story, i) => (
        <MoodBoard key={story._id} board={row(story, i)} className="mt-32 md:mt-44" />
      ))}

      <div className="mt-32 md:mt-44">
        <GalleryScene
          kicker="Every table so far"
          title="Look who came."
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

      {stories.slice(3).map((story, i) => (
        <MoodBoard key={story._id} board={row(story, i + 3)} className="mt-32 md:mt-44" />
      ))}

      <div className="mt-32 md:mt-44">
        <ZoomScene
          kicker="And next"
          label="Your table"
          src={vibe.take("16/9", "wide")?.src}
          title="Your table could be the next story."
          cta="Plan your gelato"
          href="/book"
        />
      </div>
    </div>
  );
}
