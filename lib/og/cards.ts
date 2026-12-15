import { flavorMedia as flavorPhotos } from "@/lib/figma-photos";
import { getAllFlavors, getAllStories, getFlavorBySlug, getSiteSettings, getStoryBySlug } from "@/lib/sanity/queries";
import { siteConfig } from "@/lib/site-config";
import { storyWhen } from "@/lib/story-theme";
import type { CardInput } from "./card";
import { flavorMedia, fruitNamed, homePhoto, storyMedia } from "./pick";

/**
 * Every page's share card, by its path: /og/home, /og/stories,
 * /og/stories/<slug>, /og/flavors, /og/flavors/<slug>, /og/shop, /og/book.
 * One place for all of them, so the URLs stay stable for the sitemap and the
 * structured data, and a page's metadata can name its own card.
 */

export type Card = CardInput & { alt: string };

/** Every card there is, as route segments, for building them all ahead of time. */
export async function allCards(): Promise<string[][]> {
  const [stories, flavors] = await Promise.all([getAllStories(), getAllFlavors()]);
  return [
    ["home"],
    ["stories"],
    ...stories.map((s) => ["stories", s.slug]),
    ["flavors"],
    ...flavors.map((f) => ["flavors", f.slug]),
    ["shop"],
    ["book"],
  ];
}

export async function cardFor(page: string[]): Promise<Card | null> {
  const [section, slug, ...rest] = page;
  if (rest.length) return null;

  if (section === "home" && !slug) {
    const settings = await getSiteSettings();
    return {
      alt: `${siteConfig.name}: small-batch gelato, made in Brooklyn`,
      eyebrow: "Small-batch gelato · Brooklyn",
      title: settings.homepageTagline || "Gelato is the excuse.",
      subtitle: settings.homepageSubline || "Small-batch, Brooklyn-made, meant to be shared.",
      photo: homePhoto(),
      fruit: fruitNamed("lemon", "cherries", "maracuya"),
    };
  }

  if (section === "stories" && !slug) {
    const [newest] = await getAllStories();
    const media = newest ? storyMedia(newest) : undefined;
    return {
      alt: "Stories from Adelina: people, gatherings and the gelato made for them",
      eyebrow: "Stories",
      title: "Every batch starts with a story.",
      subtitle: "People, gatherings and the gelato made for them.",
      photo: media?.photo,
      fruit: media?.photo ? media.fruit : fruitNamed("cherries", "lemon", "fig"),
    };
  }

  if (section === "stories") {
    const story = await getStoryBySlug(slug);
    if (!story) return null;
    return {
      alt: `${story.title}: a story from Adelina`,
      eyebrow: [storyWhen(story), story.place].filter(Boolean).join(" · "),
      title: story.title,
      subtitle: story.dek,
      ...storyMedia(story),
    };
  }

  if (section === "flavors" && !slug) {
    return {
      alt: "Every gelato and sorbet Adelina has made so far",
      eyebrow: "Flavors",
      title: "Everything I’ve churned so far.",
      subtitle: "Some started at a party. Some started in my kitchen on a Tuesday.",
      fruit: fruitNamed("lemon", "blackberry", "pistachio"),
    };
  }

  if (section === "flavors") {
    const flavor = await getFlavorBySlug(slug);
    if (!flavor) return null;
    const kind = /sorbet/i.test(`${flavor.name} ${flavor.slug}`) ? "Sorbet" : "Gelato";
    // "Amarena cherry, always." becomes "Finished with amarena cherry, always."; "Served on its own." stays as it is.
    const touch = flavor.finishingTouch?.trim().replace(/\.$/, "");
    const finish = !touch ? "" : /^(served|no |none|just )/i.test(touch) ? `${touch}.` : `Finished with ${touch.replace(/^./, (c) => c.toLowerCase())}.`;
    return {
      alt: `${flavor.name}, ${kind.toLowerCase()} by Adelina`,
      eyebrow: `${kind} · ${flavor.category === "experimental" ? "Experimental" : "Classic"}`,
      title: flavor.name,
      subtitle: [flavor.shortDescription, finish].filter(Boolean).join(" "),
      ...flavorMedia(flavor, flavorPhotos(flavor.slug)),
    };
  }

  if (section === "shop" && !slug) {
    return {
      alt: "Adelina pints, from the latest batch",
      eyebrow: "Shop · Pints",
      title: "This batch, while it lasts.",
      subtitle: "Add your pints, pick a pickup window, pay. That’s it.",
      fruit: fruitNamed("chocolate", "cherries", "pistachio"),
    };
  }

  if (section === "book" && !slug) {
    return {
      alt: "Book Adelina gelato for your event",
      eyebrow: "Gelato for your event",
      title: "Every story needs an excuse.",
      subtitle: "A birthday. A dinner at home. A night at your café. Tell me yours.",
      fruit: fruitNamed("maracuya", "lemon", "cherries"),
    };
  }

  return null;
}
