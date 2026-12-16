import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Resend } from "resend";
import { siteConfig } from "@/lib/site-config";
import {
  createOrderRecord,
  decrementPintDropStock,
  getPintDropFlavorName,
  orderExistsForSession,
} from "@/lib/shop";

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

  // Cards settle immediately, so a completed session should always be paid.
  // Anything else (a delayed payment method) is left alone rather than
  // logged as a sale that hasn't happened.
  if (session.payment_status !== "paid") {
    console.error(
      "Stripe webhook: session completed but not paid, skipping.",
      session.id,
      session.payment_status
    );
    return NextResponse.json({ received: true });
  }

  const metadata = session.metadata ?? {};

  let cartItems: CartMetadataItem[];
  try {
    cartItems = JSON.parse(metadata.items ?? "[]");
    if (!Array.isArray(cartItems) || cartItems.length === 0) throw new Error("empty");
  } catch {
    console.error("Stripe webhook: checkout.session.completed missing/invalid items metadata.", session.id);
    return NextResponse.json({ error: "Missing order metadata." }, { status: 400 });
  }

  // Stripe delivers each event at least once and retries on any non-2xx or
  // timeout. The Notion order row is the record that this session was
  // handled: if it's there, do nothing, so stock never drops twice and no
  // email goes out twice.
  try {
    if (await orderExistsForSession(session.id)) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (error) {
    console.error("Stripe webhook: failed to check Notion for an existing order.", error);
    return NextResponse.json({ error: "Failed to check orders." }, { status: 500 });
  }

  const flavorNames = await Promise.all(cartItems.map((item) => getPintDropFlavorName(item.id)));
  const itemsSummary = cartItems.map((item, i) => `${flavorNames[i]} ×${item.q}`).join(", ");
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.q, 0);

  const customerEmail = session.customer_details?.email ?? "";
  const customerPhone = session.customer_details?.phone ?? undefined;
  const customerName =
    session.custom_fields?.find((field) => field.key === "customer_name")?.text?.value || "Customer";
  const amountPaid = (session.amount_total ?? 0) / 100;

  // Write the order first. It is the one step that must not be lost, and it
  // is what makes a retry safe. If it fails nothing else has happened yet,
  // so return 500 and let Stripe try again.
  try {
    await createOrderRecord({
      customerName,
      customerEmail,
      customerPhone,
      itemsSummary,
      totalQuantity,
      amountPaid,
      stripeSessionId: session.id,
    });
  } catch (error) {
    console.error("Stripe webhook: failed to log order to Notion.", error);
    return NextResponse.json({ error: "Failed to record order." }, { status: 500 });
  }

  // Stock is updated after the order exists, so a retry can't lower it
  // again. If an update fails, or a pint sold that wasn't there, the order
  // email to Leandro says so and he fixes it in Notion or refunds in Stripe.
  const stockProblems: string[] = [];
  for (let i = 0; i < cartItems.length; i++) {
    const item = cartItems[i];
    try {
      const { shortBy } = await decrementPintDropStock(item.id, item.q);
      if (shortBy > 0) {
        stockProblems.push(`OVERSOLD: ${flavorNames[i]} short by ${shortBy} — refund or make more.`);
      }
    } catch (error) {
      console.error(`Stripe webhook: failed to update stock for ${item.id}.`, error);
      stockProblems.push(`STOCK NOT UPDATED: ${flavorNames[i]} ×${item.q} — lower it by hand in Notion.`);
    }
  }

  if (!RESEND_API_KEY) {
    console.error("Stripe webhook: RESEND_API_KEY missing, no order emails sent.", stockProblems);
    return NextResponse.json({ received: true });
  }

  const resend = new Resend(RESEND_API_KEY);

  if (BOOKING_NOTIFICATION_EMAIL) {
    const { error } = await resend.emails
      .send({
        from: PINT_CLUB_FROM_EMAIL || "Adelina Shop <onboarding@resend.dev>",
        to: BOOKING_NOTIFICATION_EMAIL,
        replyTo: customerEmail || undefined,
        subject: `${stockProblems.length ? "[CHECK STOCK] " : ""}Pints sold — ${itemsSummary} — ${customerName}`,
        text: [
          ...stockProblems,
          ...(stockProblems.length ? [""] : []),
          `Name: ${customerName}`,
          `Email: ${customerEmail || "—"}`,
          `Phone: ${customerPhone || "—"}`,
          `Items: ${itemsSummary}`,
          `Total quantity: ${totalQuantity}`,
          `Amount paid: $${amountPaid.toFixed(2)}`,
          `Stripe session: ${session.id}`,
          "",
          "Next: reach out to arrange how they get their pints.",
        ].join("\n"),
      })
      .catch((error: unknown) => ({ error }));
    if (error) console.error("Stripe webhook: failed to email order notification.", error);
  } else if (stockProblems.length) {
    console.error("Stripe webhook: stock problems and no BOOKING_NOTIFICATION_EMAIL to report them.", stockProblems);
  }

  if (customerEmail) {
    const { error } = await resend.emails
      .send({
        from: PINT_CLUB_FROM_EMAIL || "Adelina <onboarding@resend.dev>",
        to: customerEmail,
        replyTo: siteConfig.replyEmail,
        subject: "Your Adelina pints are confirmed",
        text: [
          `Thank you — your order is in: ${itemsSummary}.`,
          "",
          "Batches are tiny, so there are no set pickup times. Leandro will reach out",
          "personally to arrange the best way to get your pints to you.",
          "",
          "— Adelina",
        ].join("\n"),
      })
      .catch((error: unknown) => ({ error }));
    if (error) console.error("Stripe webhook: failed to email customer confirmation.", error);
  }

  return NextResponse.json({ received: true });
}
