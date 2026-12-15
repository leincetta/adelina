import type { Metadata } from "next";
import { siteConfig } from "./site-config";

export const SITE_URL = `https://${siteConfig.domain}`;

/** A page's share card, drawn by app/og: "/" is /og/home, "/stories/sala" is /og/stories/sala. */
export function cardUrl(path: string): string {
  return path === "/" ? "/og/home" : `/og${path}`;
}

/** An absolute URL on the live site, for canonicals, sitemaps and structured data. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, SITE_URL).toString();
}

interface PageMeta {
  /** The page's own title; the layout adds " — Adelina". Omit on the home page. */
  title?: string;
  /** The title on share cards, when it should differ from `title`. */
  shareTitle?: string;
  description: string;
  /** The page's path, e.g. "/stories/sala": its canonical URL. */
  path: string;
  type?: "website" | "article";
  /** For articles: the date it happened, YYYY-MM-DD. */
  publishedTime?: string;
  /** What the share card shows, for screen readers and for when it can't load. */
  imageAlt: string;
}

/**
 * Everything a page needs to be found and shared: title, description,
 * canonical URL, and the Open Graph and X tags. A page's openGraph replaces
 * the layout's whole, so every page sets all of it here, the share card
 * included: each page has its own, drawn by app/og (see lib/og/cards.ts).
 */
export function pageMetadata({ title, shareTitle, description, path, type = "website", publishedTime, imageAlt }: PageMeta): Metadata {
  const share = shareTitle ?? (title ? `${title} — ${siteConfig.name}` : `${siteConfig.name} — ${siteConfig.tagline}`);
  const image = { url: cardUrl(path), width: 1200, height: 630, alt: imageAlt, type: "image/png" };
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: share,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: "en_US",
      type,
      images: [image],
      ...(type === "article" && publishedTime ? { publishedTime, authors: [siteConfig.chef] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: share,
      description,
      images: [image],
    },
  };
}

/** A JSON-LD payload as a string that is safe inside a <script> tag. */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** Who Adelina is, for search engines: on every page, from the root layout. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: siteConfig.name,
        url: SITE_URL,
        logo: absoluteUrl("/brand/logo-ink.svg"),
        description: siteConfig.description,
        email: siteConfig.email,
        founder: { "@type": "Person", name: siteConfig.chef },
        areaServed: { "@type": "City", name: "New York" },
        address: { "@type": "PostalAddress", addressLocality: "Brooklyn", addressRegion: "NY", addressCountry: "US" },
        sameAs: [siteConfig.instagram],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: siteConfig.name,
        url: SITE_URL,
        inLanguage: "en-US",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

/** The trail back to the home page, e.g. Home › Stories › Sala. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: absoluteUrl(step.path),
    })),
  };
}
