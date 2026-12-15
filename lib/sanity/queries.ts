import type { Image } from "sanity";
import { sanityClient } from "./client";
import { urlForImage } from "./image";
import { blocksToParagraphs } from "./portable-text";
import { placeholderFlavors, placeholderStories, placeholderStory } from "../placeholder-data";
import type { Flavor, Story, StoryTheme, StorySettings } from "../types";

interface RawFlavor {
  _id: string;
  name: string;
  slug: string;
  category: "classic" | "experimental";
  shortDescription: string;
  longDescription: string;
  finishingTouch: string;
  heroImage?: Image;
  galleryImages?: Image[];
  isFeatured?: boolean;
}

interface RawStorySettings {
  homepageTagline: string;
  homepageSubline?: string;
  heroImage?: Image;
  heroVideoUrl?: string;
  ctaHeading?: string;
  storyHeading: string;
  storyIntro?: string;
  storyBody?: { _type: string; children?: { text?: string }[] }[];
  storyImage?: Image;
  chefName?: string;
  welcomeEmailSubject?: string;
  welcomeEmailBody?: string;
}

const FLAVOR_FIELDS = `
  _id,
  name,
  "slug": slug.current,
  category,
  shortDescription,
  longDescription,
  finishingTouch,
  heroImage,
  galleryImages,
  isFeatured
`;

function toFlavor(raw: RawFlavor): Flavor {
  return {
    _id: raw._id,
    name: raw.name,
    slug: raw.slug,
    category: raw.category,
    shortDescription: raw.shortDescription,
    longDescription: raw.longDescription,
    finishingTouch: raw.finishingTouch,
    heroImageUrl: urlForImage(raw.heroImage)?.width(1800).url(),
    galleryImageUrls: raw.galleryImages
      ?.map((img) => urlForImage(img)?.width(1200).url())
      .filter((url): url is string => Boolean(url)),
    isFeatured: Boolean(raw.isFeatured),
  };
}

export async function getAllFlavors(): Promise<Flavor[]> {
  if (!sanityClient) return placeholderFlavors;
  try {
    const raw = await sanityClient.fetch<RawFlavor[]>(
      `*[_type == "flavor"] | order(order asc, name asc) { ${FLAVOR_FIELDS} }`
    );
    if (!raw?.length) return placeholderFlavors;
    return withStoryFlavors(raw.map(toFlavor));
  } catch (error) {
    console.error("Sanity: failed to fetch flavors, using placeholder content.", error);
    return placeholderFlavors;
  }
}

/**
 * Flavors that placeholder stories link to but that don't exist in Sanity yet
 * (e.g. a brand-new story's sorbet). Appended so the gallery and story links
 * work before the flavor is created in Studio; dropped once it exists there.
 */
function withStoryFlavors(flavors: Flavor[]): Flavor[] {
  const linked = new Set(placeholderStories.flatMap((s) => s.flavors.map((f) => f.slug)));
  const missing = placeholderFlavors.filter(
    (f) => linked.has(f.slug) && !flavors.some((existing) => existing.slug === f.slug)
  );
  return [...flavors, ...missing];
}

export async function getFeaturedFlavors(): Promise<Flavor[]> {
  const all = await getAllFlavors();
  const featured = all.filter((f) => f.isFeatured);
  return featured.length ? featured : all.slice(0, 4);
}

export async function getFlavorBySlug(slug: string): Promise<Flavor | null> {
  if (!sanityClient) {
    return placeholderFlavors.find((f) => f.slug === slug) ?? null;
  }
  try {
    const raw = await sanityClient.fetch<RawFlavor | null>(
      `*[_type == "flavor" && slug.current == $slug][0] { ${FLAVOR_FIELDS} }`,
      { slug }
    );
    if (!raw) return placeholderFlavors.find((f) => f.slug === slug) ?? null;
    return toFlavor(raw);
  } catch (error) {
    console.error(`Sanity: failed to fetch flavor "${slug}", using placeholder content.`, error);
    return placeholderFlavors.find((f) => f.slug === slug) ?? null;
  }
}

export async function getAllFlavorSlugs(): Promise<string[]> {
  const all = await getAllFlavors();
  return all.map((f) => f.slug);
}

export async function getSiteSettings(): Promise<StorySettings> {
  if (!sanityClient) return placeholderStory;
  try {
    const raw = await sanityClient.fetch<RawStorySettings | null>(
      `*[_type == "siteSettings"][0] {
        homepageTagline,
        homepageSubline,
        heroImage,
        "heroVideoUrl": heroVideo.asset->url,
        ctaHeading,
        storyHeading,
        storyIntro,
        storyBody,
        storyImage,
        chefName,
        welcomeEmailSubject,
        welcomeEmailBody
      }`
    );
    if (!raw) return placeholderStory;
    const storyBody = blocksToParagraphs(raw.storyBody);
    return {
      homepageTagline: raw.homepageTagline || placeholderStory.homepageTagline,
      homepageSubline: raw.homepageSubline,
      heroImageUrl: urlForImage(raw.heroImage)?.width(2200).url(),
      heroVideoUrl: raw.heroVideoUrl,
      ctaHeading: raw.ctaHeading || placeholderStory.ctaHeading,
      storyHeading: raw.storyHeading || placeholderStory.storyHeading,
      storyIntro: raw.storyIntro,
      storyBody: storyBody.length ? storyBody : placeholderStory.storyBody,
      storyImageUrl: urlForImage(raw.storyImage)?.width(1600).url(),
      chefName: raw.chefName || placeholderStory.chefName,
      welcomeEmailSubject: raw.welcomeEmailSubject || placeholderStory.welcomeEmailSubject,
      welcomeEmailBody: raw.welcomeEmailBody || placeholderStory.welcomeEmailBody,
    };
  } catch (error) {
    console.error("Sanity: failed to fetch site settings, using placeholder content.", error);
    return placeholderStory;
  }
}

export interface ShopSettings {
  pickupAddress?: string;
  deliveryFee: number;
}

/**
 * Deliberately separate from getSiteSettings(): pickupAddress must never
 * reach a public page. Only call this from server-side checkout/webhook/
 * success code, never from /shop's own rendering.
 */
export async function getShopSettings(): Promise<ShopSettings> {
  if (!sanityClient) return { deliveryFee: 0 };
  try {
    const raw = await sanityClient.fetch<{ pickupAddress?: string; deliveryFee?: number } | null>(
      `*[_type == "siteSettings"][0] { pickupAddress, deliveryFee }`
    );
    return {
      pickupAddress: raw?.pickupAddress,
      deliveryFee: raw?.deliveryFee ?? 0,
    };
  } catch (error) {
    console.error("Sanity: failed to fetch shop settings.", error);
    return { deliveryFee: 0 };
  }
}

/**
 * Narrower than getShopSettings(): selects only deliveryFee, which is safe
 * to pass to client components (e.g. the cart panel needs to show it before
 * checkout). Never add pickupAddress to this query.
 */
export async function getPublicDeliveryFee(): Promise<number> {
  if (!sanityClient) return 0;
  try {
    const raw = await sanityClient.fetch<{ deliveryFee?: number } | null>(
      `*[_type == "siteSettings"][0] { deliveryFee }`
    );
    return raw?.deliveryFee ?? 0;
  } catch (error) {
    console.error("Sanity: failed to fetch delivery fee.", error);
    return 0;
  }
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

interface RawStory {
  _id: string;
  title: string;
  slug: string;
  date: string;
  dateLabel?: string;
  place?: string;
  dek: string;
  people?: { name: string; role?: string }[];
  heroImage?: Image;
  chapters?: { label?: string; heading?: string; body: string; image?: Image; imageCaption?: string }[];
  pullQuote?: string;
  punctum?: string;
  punctumEs?: string;
  inside?: { name: string; detail?: string }[];
  flavors?: { note?: string; flavor?: RawFlavor | null }[];
  tasteHeading?: string;
  tasteBody?: string;
  theme?: Partial<StoryTheme>;
}

const DEFAULT_THEME: StoryTheme = {
  background: "#f6f0e5",
  foreground: "#241b14",
  accent: "#ee422a",
  display: "mint",
  motif: "title",
};

const STORY_FIELDS = `
  _id,
  title,
  "slug": slug.current,
  date,
  dateLabel,
  place,
  dek,
  people[]{ name, role },
  heroImage,
  chapters[]{ label, heading, body, image, imageCaption },
  pullQuote,
  punctum,
  punctumEs,
  inside[]{ name, detail },
  flavors[]{ note, "flavor": flavor->{ ${FLAVOR_FIELDS} } },
  tasteHeading,
  tasteBody,
  theme
`;

function toStory(raw: RawStory): Story {
  return {
    _id: raw._id,
    title: raw.title,
    slug: raw.slug,
    date: raw.date,
    dateLabel: raw.dateLabel,
    place: raw.place,
    dek: raw.dek,
    people: raw.people ?? [],
    heroImageUrl: urlForImage(raw.heroImage)?.width(2200).url(),
    chapters: (raw.chapters ?? []).map((c) => ({
      label: c.label,
      heading: c.heading,
      body: c.body,
      imageUrl: urlForImage(c.image)?.width(1600).url(),
      imageCaption: c.imageCaption,
    })),
    pullQuote: raw.pullQuote,
    punctum: raw.punctum,
    punctumEs: raw.punctumEs,
    inside: raw.inside ?? [],
    flavors: (raw.flavors ?? [])
      .filter((link): link is { note?: string; flavor: RawFlavor } => Boolean(link.flavor))
      .map((link) => ({ flavor: toFlavor(link.flavor), note: link.note })),
    tasteHeading: raw.tasteHeading,
    tasteBody: raw.tasteBody,
    theme: { ...DEFAULT_THEME, ...stripEmpty(raw.theme) },
  };
}

function stripEmpty<T extends object>(obj?: T): Partial<T> {
  if (!obj) return {};
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined && value !== null && value !== "")
  ) as Partial<T>;
}

/** Placeholder stories link flavors by slug; resolve them against the real flavor list. */
async function resolvePlaceholderStories(): Promise<Story[]> {
  const flavors = await getAllFlavors();
  // Newest first, matching the order(date desc) used for Sanity stories.
  return [...placeholderStories]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((story) => ({
      ...story,
      flavors: story.flavors.flatMap(({ slug, note }) => {
        const flavor = flavors.find((f) => f.slug === slug);
        return flavor ? [{ flavor, note }] : [];
      }),
    }));
}

export async function getAllStories(): Promise<Story[]> {
  if (!sanityClient) return resolvePlaceholderStories();
  try {
    const raw = await sanityClient.fetch<RawStory[]>(
      `*[_type == "story" && defined(slug.current)] | order(date desc) { ${STORY_FIELDS} }`
    );
    if (!raw?.length) return resolvePlaceholderStories();
    return raw.map(toStory);
  } catch (error) {
    console.error("Sanity: failed to fetch stories, using placeholder content.", error);
    return resolvePlaceholderStories();
  }
}

export async function getStoryBySlug(slug: string): Promise<Story | null> {
  const stories = await getAllStories();
  return stories.find((s) => s.slug === slug) ?? null;
}

/** Every story a flavor has lived in, newest first, with that story's note on the flavor. */
export async function getStoriesForFlavor(
  flavorSlug: string
): Promise<{ story: Story; note?: string }[]> {
  const stories = await getAllStories();
  return stories.flatMap((story) => {
    const link = story.flavors.find((l) => l.flavor.slug === flavorSlug);
    return link ? [{ story, note: link.note }] : [];
  });
}

/** How many stories each flavor appears in, keyed by flavor slug. */
export async function getStoryCountsByFlavor(): Promise<Record<string, number>> {
  const stories = await getAllStories();
  const counts: Record<string, number> = {};
  for (const story of stories) {
    for (const { flavor } of story.flavors) {
      counts[flavor.slug] = (counts[flavor.slug] ?? 0) + 1;
    }
  }
  return counts;
}
