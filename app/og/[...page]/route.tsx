import { shareCard } from "@/lib/og/card";
import { allCards, cardFor } from "@/lib/og/cards";

// Every card is drawn at build time; a path that isn't a page is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await allCards()).map((page) => ({ page }));
}

/** A page's share card, as a 1200×630 PNG. See lib/og/cards.ts. */
export async function GET(_request: Request, { params }: { params: Promise<{ page: string[] }> }) {
  const { page } = await params;
  const card = await cardFor(page);
  if (!card) return new Response("Not found", { status: 404 });
  const image = await shareCard(card);
  image.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  return image;
}
