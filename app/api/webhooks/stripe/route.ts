import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Resend } from "resend";
import { decrementPintDropStock, createOrderRecord } from "@/lib/shop";
import { getShopSettings } from "@/lib/sanity/queries";

interface CartMetadataItem {
  id: string;
  q: number;
}

export async function POST(request: Request) {
  const {
    STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET,
    RESEND_API_KEY,
    BOOKING_NOTIFICATION_EMAIL,
    PINT_CLUB_FROM_EMAIL,
  } = process.env;

  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
    console.error("Stripe webhook: missing STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET.");
    return NextResponse.json({ error: "Not configured." }, { status: 500 });
  }

  const stripe = new Stripe(STRIPE_SECRET_KEY);
  const signature = request.headers.get("stripe-signature");
  // Stripe requires the *raw* body for signature verification — must read
  // as text before anything else touches this request.
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("Missing stripe-signature header.");
    event = stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error("Stripe webhook: signature verification failed.", error);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const metadata = session.metadata ?? {};
  const pickupWindow = metadata.pickupWindow || undefined;

  let cartItems: CartMetadataItem[];
  try {
    cartItems = JSON.parse(metadata.items ?? "[]");
    if (!Array.isArray(cartItems) || cartItems.length === 0) throw new Error("empty");
  } catch {
    console.error("Stripe webhook: checkout.session.completed missing/invalid items metadata.", session.id);
    return NextResponse.json({ error: "Missing order metadata." }, { status: 400 });
  }

  // Critical path: keep the public shop page accurate. If any item fails,
  // return 500 so Stripe retries the whole webhook. Known tradeoff: a retry
  // after a *partial* failure would re-decrement whatever already succeeded
  // — accepted at this order volume rather than building compensating
  // transactions; the fix if it ever happens is a manual reconcile in Notion.
  const flavorNames: string[] = [];
  try {
    for (const item of cartItems) {
      const { flavorName } = await decrementPintDropStock(item.id, item.q);
      flavorNames.push(flavorName);
    }
  } catch (error) {
    console.error("Stripe webhook: failed to update Notion inventory.", error);
    return NextResponse.json({ error: "Failed to update inventory." }, { status: 500 });
  }

  const itemsSummary = cartItems.map((item, i) => `${flavorNames[i]} ×${item.q}`).join(", ");
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.q, 0);

  const customerEmail = session.customer_details?.email ?? "";
  const customerPhone = session.customer_details?.phone ?? undefined;
  const customerName =
    session.custom_fields?.find((field) => field.key === "customer_name")?.text?.value || "Customer";
  const amountPaid = (session.amount_total ?? 0) / 100;

  // Everything below is best-effort — each independently caught, so one
  // failing (e.g. Notion hiccup) doesn't block the others or the response.
  try {
    await createOrderRecord({
      customerName,
      customerEmail,
      customerPhone,
      itemsSummary,
      totalQuantity,
      amountPaid,
      fulfillmentType: "pickup",
      pickupWindow,
      stripeSessionId: session.id,
    });
  } catch (error) {
    console.error("Stripe webhook: failed to log order to Notion.", error);
  }

  if (RESEND_API_KEY) {
    const resend = new Resend(RESEND_API_KEY);
    const { pickupAddress } = await getShopSettings();

    if (BOOKING_NOTIFICATION_EMAIL) {
      try {
        await resend.emails.send({
          from: PINT_CLUB_FROM_EMAIL || "Adelina Shop <onboarding@resend.dev>",
          to: BOOKING_NOTIFICATION_EMAIL,
          replyTo: customerEmail || undefined,
          subject: `Pints sold — ${itemsSummary} — ${customerName}`,
          text: [
            `Name: ${customerName}`,
            `Email: ${customerEmail || "—"}`,
            `Phone: ${customerPhone || "—"}`,
            `Items: ${itemsSummary}`,
            `Total quantity: ${totalQuantity}`,
            `Amount paid: $${amountPaid.toFixed(2)}`,
            `Pickup window: ${pickupWindow || "—"}`,
            `Stripe session: ${session.id}`,
          ].join("\n"),
        });
      } catch (error) {
        console.error("Stripe webhook: failed to email order notification.", error);
      }
    }

    if (customerEmail) {
      try {
        await resend.emails.send({
          from: PINT_CLUB_FROM_EMAIL || "Adelina <onboarding@resend.dev>",
          to: customerEmail,
          subject: "Your Adelina pints are confirmed",
          text: [
            `You're set — ${itemsSummary}, ready for pickup.`,
            "",
            `Window: ${pickupWindow}`,
            `Address: ${pickupAddress || "We'll follow up with the address."}`,
            "",
            "See you then.",
            "",
            "— Adelina",
          ].join("\n"),
        });
      } catch (error) {
        console.error("Stripe webhook: failed to email customer confirmation.", error);
      }
    }
  }

  return NextResponse.json({ received: true });
}
