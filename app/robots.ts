import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/**
 * Search engines may read every public page; the Studio, the API and the
 * shop's order confirmation stay out. Preview deploys on Vercel are closed to
 * crawlers entirely, so only adelina.nyc ever shows up in search.
 */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api/", "/shop/success"] },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
