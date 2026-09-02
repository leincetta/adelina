import type { PageObjectResponse } from "@notionhq/client";
import { notion } from "./notion";
import type { PintDrop } from "./types";

const INVENTORY_DATA_SOURCE_ID = process.env.NOTION_INVENTORY_DATA_SOURCE_ID;
const ORDERS_DATA_SOURCE_ID = process.env.NOTION_ORDERS_DATA_SOURCE_ID;

function isFullPage(page: unknown): page is PageObjectResponse {
  return Boolean(page) && typeof page === "object" && "properties" in (page as object);
}

function richTextToString(prop: unknown): string {
  if (
    !prop ||
    typeof prop !== "object" ||
    !("rich_text" in prop) ||
    !Array.isArray((prop as { rich_text: unknown }).rich_text)
  ) {
    return "";
  }
  return (prop as { rich_text: { plain_text: string }[] }).rich_text
    .map((t) => t.plain_text)
    .join("");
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

  const deliveryProp = props["Delivery Available"];
  const deliveryAvailable =
    deliveryProp?.type === "checkbox" ? deliveryProp.checkbox : false;

  const pickupWindowsText = richTextToString(props["Pickup Windows"]);
  const pickupWindows = pickupWindowsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    notionPageId: page.id,
    flavorName,
    quantityAvailable,
    price,
    pickupWindows,
    deliveryAvailable,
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
 * fix it with a manual refund via the Stripe dashboard rather than building
 * reservation/hold logic the scale doesn't need.
 */
export async function decrementPintDropStock(
  pageId: string,
  quantityPurchased: number
): Promise<{ flavorName: string }> {
  if (!notion) throw new Error("Notion is not configured.");
  const drop = await getPintDropById(pageId);
  if (!drop) throw new Error(`Pint drop ${pageId} not found in Notion.`);

  const newQuantity = Math.max(0, drop.quantityAvailable - quantityPurchased);
  await notion.pages.update({
    page_id: pageId,
    properties: {
      "Quantity Available": { number: newQuantity },
    },
  });

  return { flavorName: drop.flavorName };
}

interface OrderRecord {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  /** e.g. "Zabaione ×2, Fig & Port ×1" — one order can span several flavors. */
  itemsSummary: string;
  totalQuantity: number;
  amountPaid: number;
  fulfillmentType: "pickup" | "delivery";
  pickupWindow?: string;
  deliveryAddress?: string;
  stripeSessionId: string;
}

/** Best-effort — callers should catch failures rather than let a Notion hiccup block order confirmation. */
export async function createOrderRecord(order: OrderRecord): Promise<void> {
  if (!notion || !ORDERS_DATA_SOURCE_ID) {
    console.error("Notion: order logging skipped, not configured.");
    return;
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
      Fulfillment: {
        select: { name: order.fulfillmentType === "pickup" ? "Pickup" : "Delivery" },
      },
      "Pickup Window": order.pickupWindow
        ? { rich_text: [{ text: { content: order.pickupWindow } }] }
        : { rich_text: [] },
      "Delivery Address": order.deliveryAddress
        ? { rich_text: [{ text: { content: order.deliveryAddress } }] }
        : { rich_text: [] },
      Status: { select: { name: "Paid" } },
      "Order Date": { date: { start: new Date().toISOString() } },
      "Stripe Session ID": { rich_text: [{ text: { content: order.stripeSessionId } }] },
    },
  });
}
