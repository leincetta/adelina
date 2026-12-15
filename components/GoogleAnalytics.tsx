import Script from "next/script";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

/**
 * Loaded only on the live site (Vercel's production environment), so local
 * dev and preview deploys don't pollute the numbers. Page views on client-side
 * navigation are counted by GA4's enhanced measurement (browser history
 * changes), which is on by default in the GA property.
 */
export function GoogleAnalytics() {
  if (!GA_MEASUREMENT_ID || process.env.VERCEL_ENV !== "production") return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}');
        `}
      </Script>
    </>
  );
}
