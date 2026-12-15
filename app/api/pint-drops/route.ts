import { getActivePintDrops } from "@/lib/shop";

// Feeds the site-wide "pints left" banner. Re-read Notion at most once a minute.
export const revalidate = 60;

export async function GET() {
  const drops = await getActivePintDrops();
  return Response.json({
    drops: drops
      .filter((d) => d.quantityAvailable > 0)
      .map((d) => ({
        id: d.notionPageId,
        flavorName: d.flavorName,
        quantityAvailable: d.quantityAvailable,
        price: d.price,
      })),
  });
}
