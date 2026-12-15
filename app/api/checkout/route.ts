import { siteConfig } from "@/lib/site-config";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { checkoutSchema } from "@/lib/checkout-schema";
import { getPintDropById } from "@/lib/shop";
import { getAllFlavors } from "@/lib/sanity/queries";

export async function POST(request: Request) {
  if (!siteConfig.shopOpen) return NextResponse.json({ error: "The shop is closed for now." }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check your order and try again.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { STRIPE_SECRET_KEY } = process.env;
  if (!STRIPE_SECRET_KEY) {
    console.error("Checkout: missing STRIPE_SECRET_KEY env var.");
    return NextResponse.json(
      { error: "The shop isn't set up to take orders yet — check back soon." },
      { status: 500 }
    );
  }

  const { items, pickupWindow } = parsed.data;

  // Re-fetch every item fresh from Notion — never trust client-supplied
  // price/stock/flavor data for a cart that may be minutes old.
  const drops = await Promise.all(items.map((item) => getPintDropById(item.pintDropId)));

  for (let i = 0; i < items.length; i++) {
    const drop = drops[i];
    if (!drop) {
      return NextResponse.json({ error: "One of these drops isn't available anymore." }, { status: 404 });
    }
    if (drop.quantityAvailable < items[i].quantity) {
      return NextResponse.json(
        { error: `Only ${drop.quantityAvailable} of ${drop.flavorName} left — refresh and try again.` },
        { status: 409 }
      );
    }
  }

  const nonNullDrops = drops as NonNullable<(typeof drops)[number]>[];

  const commonWindows = nonNullDrops.reduce<string[]>(
    (common, drop, i) => (i === 0 ? drop.pickupWindows : common.filter((w) => drop.pickupWindows.includes(w))),
    []
  );
  if (!commonWindows.includes(pickupWindow)) {
    return NextResponse.json(
      { error: "Choose a pickup window shared by everything in your cart." },
      { status: 400 }
    );
  }

  const flavors = await getAllFlavors();

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = nonNullDrops.map((drop, i) => {
    const flavor = flavors.find((f) => f.name === drop.flavorName);
    return {
      price_data: {
        currency: "usd",
        product_data: {
          name: `Adelina — ${drop.flavorName} pint`,
          images: flavor?.heroImageUrl ? [flavor.heroImageUrl] : undefined,
        },
        unit_amount: Math.round(drop.price * 100),
      },
      quantity: items[i].quantity,
    };
  });

  // Derived from the actual incoming request (not a hardcoded domain) so this
  // works correctly in local dev, preview deployments, and production alike.
  const baseUrl = new URL(request.url).origin;
  const stripe = new Stripe(STRIPE_SECRET_KEY);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${baseUrl}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/shop`,
      custom_fields: [
        {
          key: "customer_name",
          label: { type: "custom", custom: "Your name" },
          type: "text",
        },
      ],
      metadata: {
        // Compact on purpose — Stripe caps metadata values at 500 characters.
        // Names aren't needed here: the webhook re-fetches them from Notion
        // per item anyway (for the stock decrement), and the success page
        // reads names straight from the Stripe line items instead.
        items: JSON.stringify(items.map((item) => ({ id: item.pintDropId, q: item.quantity }))),
        pickupWindow,
      },
    });

    if (!session.url) {
      throw new Error("Stripe session created without a URL.");
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout: failed to create Stripe session.", error);
    return NextResponse.json(
      { error: "We couldn't start checkout. Please try again." },
      { status: 502 }
    );
  }
}
