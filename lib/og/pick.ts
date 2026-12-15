import { type Asset, cutoutsForStory, cutoutsOf, dealPageMedia, fruitOf, photosOf } from "@/lib/figma-photos";
import { storyFruitText } from "@/lib/story-theme";
import type { Flavor, Story } from "@/lib/types";
import { firstPhoto } from "./card";

/** The shared fruit cut-outs by name ("lemon", "cherries", "maracuya"), in the order asked. */
export function fruitNamed(...names: string[]): string[] {
  const vibe = cutoutsOf("vibe");
  return names.flatMap((n) => vibe.filter((a) => fruitOf(a) === n).slice(0, 1).map((a) => a.src));
}

/** A story's own media for its card: its first photo, and only its own fruit. */
export function storyMedia(story: Story) {
  return {
    photo: firstPhoto(photosOf(story.slug)) ?? story.heroImageUrl,
    fruit: cutoutsForStory(story.slug, storyFruitText(story)).map((a) => a.src),
  };
}

/** A flavor's own media for its card: its photo once it has one, and the fruit in its name. */
export function flavorMedia(flavor: Flavor, photos: Asset[]) {
  return {
    photo: firstPhoto(photos) ?? flavor.heroImageUrl,
    // Its name, and what goes on top (an amarena brings the cherries).
    fruit: cutoutsForStory(flavor.slug, `${flavor.name} ${flavor.slug} ${flavor.finishingTouch ?? ""}`).map((a) => a.src),
  };
}

/** The home page's own photo (from its Notion page), if it has one. */
export function homePhoto(): string | undefined {
  return firstPhoto(dealPageMedia("home", 1, []).flat());
}
