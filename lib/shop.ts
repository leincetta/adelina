import type { PageObjectResponse } from "@notionhq/client";
import { notion } from "./notion";
import type { PintDrop } from "./types";

const INVENTORY_DATA_SOURCE_ID = process.env.NOTION_INVENTORY_DATA_SOURCE_ID;
const ORDERS_DATA_SOURCE_ID = process.env.NOTION_ORDERS_DATA_SOURCE_ID;

function isFullPage(page: unknown): page is PageObjectResponse {
  return Boolean(page) && typeof page === "object" && "properties" in (page as object);
}

function toPintDrop(page: PageObjectResponse): PintDrop | null {
  const props = page.properties;
  const flavorProp = props["Flavor"];
  const flavorName =
    flavorProp?.type === "select" ? flavorProp.select?.name : undefined;
  if (!flavorName) return null;

  const quantityProp = props["Quantity Available"];
  const quantityAvailable =
    quantityProp?.type === "number" ? quantityProp.number ?? 0 : 0;

  const priceProp = props["Price"];
  const price = priceProp?.type === "number" ? priceProp.number ?? 0 : 0;

  return {
    notionPageId: page.id,
    flavorName,
    quantityAvailable,
    price,
  };
}

/** Active listings from the "Pint Drops" database, edited directly in Notion. */
export async function getActivePintDrops(): Promise<PintDrop[]> {
  if (!notion || !INVENTORY_DATA_SOURCE_ID) return [];
  try {
    const res = await notion.dataSources.query({
      data_source_id: INVENTORY_DATA_SOURCE_ID,
      filter: { property: "Active", checkbox: { equals: true } },
    });
    return res.results
      .filter(isFullPage)
      .map(toPintDrop)
      .filter((drop): drop is PintDrop => drop !== null);
  } catch (error) {
    console.error("Notion: failed to fetch pint drops.", error);
    return [];
  }
}

export async function getPintDropById(pageId: string): Promise<PintDrop | null> {
  if (!notion) return null;
  try {
    const page = await notion.pages.retrieve({ page_id: pageId });
    if (!isFullPage(page)) return null;
    return toPintDrop(page);
  } catch (error) {
    console.error(`Notion: failed to fetch pint drop ${pageId}.`, error);
    return null;
  }
}

/**
 * Notion has no atomic decrement, so this is read-current-then-write. At this
 * business's volume a true double-sale race is very unlikely; if it happens,
 * `shortBy` reports it so the order email can flag it for a manual refund
 * rather than building reservation/hold logic the scale doesn't need.
 */
export async function decrementPintDropStock(
  pageId: string,
  quantityPurchased: number
): Promise<{ flavorName: string; shortBy: number }> {
  if (!notion) throw new Error("Notion is not configured.");
  const drop = await getPintDropById(pageId);
  if (!drop) throw new Error(`Pint drop ${pageId} not found in Notion.`);

  const shortBy = Math.max(0, quantityPurchased - drop.quantityAvailable);
  const newQuantity = Math.max(0, drop.quantityAvailable - quantityPurchased);
  await notion.pages.update({
    page_id: pageId,
    properties: {
      "Quantity Available": { number: newQuantity },
    },
  });

  return { flavorName: drop.flavorName, shortBy };
}

/** Flavor name for a drop without touching stock; falls back to the page id. */
export async function getPintDropFlavorName(pageId: string): Promise<string> {
  return (await getPintDropById(pageId))?.flavorName ?? pageId;
}

/**
 * True when an order for this Stripe Checkout Session is already in Notion.
 * The webhook uses it to ignore Stripe's retries of an order it already handled.
 */
export async function orderExistsForSession(stripeSessionId: string): Promise<boolean> {
  if (!notion || !ORDERS_DATA_SOURCE_ID) return false;
  const res = await notion.dataSources.query({
    data_source_id: ORDERS_DATA_SOURCE_ID,
    filter: { property: "Stripe Session ID", rich_text: { equals: stripeSessionId } },
    page_size: 1,
  });
  return res.results.length > 0;
}

interface OrderRecord {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  /** e.g. "Zabaione ×2, Fig & Port ×1" — one order can span several flavors. */
  itemsSummary: string;
  totalQuantity: number;
  amountPaid: number;
  stripeSessionId: string;
}

/** Throws when Notion isn't configured or the write fails, so the webhook can ask Stripe to retry. */
export async function createOrderRecord(order: OrderRecord): Promise<void> {
  if (!notion || !ORDERS_DATA_SOURCE_ID) {
    throw new Error("Notion orders database is not configured.");
  }

  await notion.pages.create({
    parent: { data_source_id: ORDERS_DATA_SOURCE_ID, type: "data_source_id" },
    properties: {
      Order: {
        title: [
          {
            text: {
              content: `${order.itemsSummary} — ${order.customerName}`,
            },
          },
        ],
      },
      Email: { email: order.customerEmail || null },
      Phone: order.customerPhone
        ? { rich_text: [{ text: { content: order.customerPhone } }] }
        : { rich_text: [] },
      Flavor: { rich_text: [{ text: { content: order.itemsSummary } }] },
      Quantity: { number: order.totalQuantity },
      "Amount Paid": { number: order.amountPaid },
      // No set pickup times for now: Leandro arranges the handoff with each
      // customer personally, then fills in Fulfillment himself.
      Status: { select: { name: "Paid" } },
      "Order Date": { date: { start: new Date().toISOString() } },
      "Stripe Session ID": { rich_text: [{ text: { content: order.stripeSessionId } }] },
    },
  });
}

function normalizeFlavorName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Spanish name in the Notion "Pint Drops" select → name on the flavor page.
// Goes away once each drop links to its flavor page in Notion instead of
// matching by name.
const FLAVOR_NAME_ALIASES: Record<string, string> = {
  sambayon: "zabaione",
};

/** Finds the flavor page (photo, story) for a drop, ignoring accents, case and the aliases above. */
export function findFlavorForDrop<T extends { name: string }>(
  flavors: T[],
  dropFlavorName: string
): T | undefined {
  const key = normalizeFlavorName(dropFlavorName);
  const target = FLAVOR_NAME_ALIASES[key] ?? key;
  return flavors.find((flavor) => normalizeFlavorName(flavor.name) === target);
}
