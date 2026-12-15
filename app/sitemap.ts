import { siteConfig } from "@/lib/site-config";
import type { MetadataRoute } from "next";
import { getAllFlavors, getAllStories } from "@/lib/sanity/queries";
import { absoluteUrl, cardUrl } from "@/lib/seo";

/**
 * Every public page, for search engines: the five main pages, each story and
 * each flavor. Left out on purpose: /studio, /join (it redirects), the shop's
 * order confirmation and the API.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [stories, flavors] = await Promise.all([getAllStories(), getAllFlavors()]);
  const newest = stories.map((s) => s.date).sort().at(-1);
  const lastModified = newest ? new Date(`${newest}T00:00:00Z`) : undefined;

  return [
    { url: absoluteUrl("/"), lastModified, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/stories"), lastModified, changeFrequency: "weekly", priority: 0.9 },
    ...stories.map((story) => ({
      url: absoluteUrl(`/stories/${story.slug}`),
      lastModified: new Date(`${story.date}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: [absoluteUrl(cardUrl(`/stories/${story.slug}`))],
    })),
    { url: absoluteUrl("/flavors"), changeFrequency: "weekly", priority: 0.8 },
    ...flavors.map((flavor) => ({
      url: absoluteUrl(`/flavors/${flavor.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
      images: [absoluteUrl(cardUrl(`/flavors/${flavor.slug}`))],
    })),
    ...(siteConfig.shopOpen ? [{ url: absoluteUrl("/shop"), changeFrequency: "daily" as const, priority: 0.7 }] : []),
    { url: absoluteUrl("/book"), changeFrequency: "monthly", priority: 0.8 },
  ];
}
