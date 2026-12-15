import { sanityClient } from "./client";
import { urlForImage } from "./image";
import { blocksToParagraphs } from "./portable-text";
import type { Image } from "sanity";
import { getNotionContent, type NotionFlavor } from "../notion-content";
import { placeholderFlavors, placeholderStory } from "../placeholder-data";
import type { Flavor, Story, StorySettings } from "../types";

// Stories and flavors come from Notion (lib/notion-content.ts). Site settings
// and shop settings still come from Sanity until they move into code.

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

// ---------------------------------------------------------------------------
// Flavors
// ---------------------------------------------------------------------------

/** A Notion flavor as the pages see it, without its Notion id and order. */
function asFlavor(f: NotionFlavor): Flavor {
  return {
    _id: f._id,
    name: f.name,
    slug: f.slug,
    category: f.category,
    shortDescription: f.shortDescription,
    longDescription: f.longDescription,
    finishingTouch: f.finishingTouch,
    isFeatured: f.isFeatured,
  };
}

/** Every flavor with Website ticked in Recipes, in the recipe's Order. Falls back to placeholder-data. */
export async function getAllFlavors(): Promise<Flavor[]> {
  const content = await getNotionContent();
  if (!content?.flavors.length) return placeholderFlavors;
  return content.flavors.map(asFlavor);
}

export async function getFeaturedFlavors(): Promise<Flavor[]> {
  const all = await getAllFlavors();
  const featured = all.filter((f) => f.isFeatured);
  return featured.length ? featured : all.slice(0, 4);
}

export async function getFlavorBySlug(slug: string): Promise<Flavor | null> {
  const all = await getAllFlavors();
  return all.find((f) => f.slug === slug) ?? null;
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

/**
 * Every story with Publish ticked in Historias, newest first. Never a Kind =
 * Page row. When Notion can't be reached there are no stories: an
 * unapproved story must never show.
 */
export async function getAllStories(): Promise<Story[]> {
  const content = await getNotionContent();
  if (!content) return [];
  const byId = new Map(content.flavors.map((f) => [f.notionId, f]));
  return content.stories.map(({ flavorIds, flavorNotes, ...story }) => ({
    ...story,
    flavors: flavorIds.flatMap((id) => {
      const found = byId.get(id);
      return found ? [{ flavor: asFlavor(found), note: flavorNotes[found.name.toLowerCase()] }] : [];
    }),
  }));
}

export async function getStoryBySlug(slug: string): Promise<Story | null> {
  const stories = await getAllStories();
  return stories.find((s) => s.slug === slug) ?? null;
}
