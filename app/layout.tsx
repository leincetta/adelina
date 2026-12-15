import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteConfig } from "@/lib/site-config";
import { jsonLd, organizationJsonLd } from "@/lib/seo";
import "./globals.css";

// KH Teka (Medium, licensed) is the house typeface for everything:
// body, labels and the big uppercase headlines.
const teka = localFont({
  src: "./fonts/KHTeka-Medium.woff2",
  variable: "--font-teka",
  weight: "500",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(`https://${siteConfig.domain}`),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.chef }],
  creator: siteConfig.chef,
  category: "food",
  // Pages set their own canonical URL (lib/seo.ts); none here, or every page would inherit the home's.
  openGraph: {
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: `https://${siteConfig.domain}`,
    siteName: siteConfig.name,
    type: "website",
    locale: "en_US",
    // The home's card, for any page that doesn't name its own (the 404, the Studio).
    images: [{ url: "/og/home", width: 1200, height: 630, alt: `${siteConfig.name}: small-batch gelato, made in Brooklyn` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/og/home"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f0e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${teka.variable} h-full`}>
      <body className="min-h-full bg-surface text-content antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationJsonLd()) }} />
        {children}
      </body>
    </html>
  );
}
