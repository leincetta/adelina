import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Resend } from "resend";
import { siteConfig } from "@/lib/site-config";
import { brandedEmail, CUSTOMER_FROM } from "@/lib/email";
import {
  createOrderRecord,
  decrementPintDropStock,
  findOrderForSession,
  getPintDropFlavorName,
  markOrderRefunded,
  restockPintDrop,
} from "@/lib/shop";

interface CartMetadataItem {
  id: string;
  q: number;
}

/** The pints in a session, from the cart the checkout route wrote into its metadata. */
function parseCartItems(session: Stripe.Checkout.Session): CartMetadataItem[] | null {
  try {
    const items = JSON.parse(session.metadata?.items ?? "[]");
    return Array.isArray(items) && items.length > 0 ? items : null;
  } catch {
    return null;
  }
}

async function summarize(cartItems: CartMetadataItem[]) {
  const flavorNames = await Promise.all(cartItems.map((item) => getPintDropFlavorName(item.id)));
  return {
    flavorNames,
    itemsSummary: cartItems.map((item, i) => `${flavorNames[i]} ×${item.q}`).join(", "),
  };
}

function resendClient() {
  const { RESEND_API_KEY } = process.env;
  return RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;
}

const fromAddress = () => process.env.PINT_CLUB_FROM_EMAIL || "Adelina <onboarding@resend.dev>";

export async function POST(request: Request) {
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = process.env;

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

  if (event.type === "checkout.session.completed") {
    return handlePaidOrder(event.data.object);
  }
  if (event.type === "charge.refunded") {
    return handleRefund(stripe, event.data.object);
  }
  return NextResponse.json({ received: true });
}

async function handlePaidOrder(session: Stripe.Checkout.Session) {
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

  const cartItems = parseCartItems(session);
  if (!cartItems) {
    console.error("Stripe webhook: checkout.session.completed missing/invalid items metadata.", session.id);
    return NextResponse.json({ error: "Missing order metadata." }, { status: 400 });
  }

  // Stripe delivers each event at least once and retries on any non-2xx or
  // timeout. The Notion order row is the record that this session was
  // handled: if it's there, do nothing, so stock never drops twice and no
  // email goes out twice.
  try {
    if (await findOrderForSession(session.id)) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (error) {
    console.error("Stripe webhook: failed to check Notion for an existing order.", error);
    return NextResponse.json({ error: "Failed to check orders." }, { status: 500 });
  }

  const { flavorNames, itemsSummary } = await summarize(cartItems);
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.q, 0);

  const customerEmail = session.customer_details?.email ?? "";
  const customerPhone = session.customer_details?.phone ?? undefined;
  const customerName =
    session.custom_fields?.find((field) => field.key === "customer_name")?.text?.value || "Customer";
  const amountPaid = (session.amount_total ?? 0) / 100;
  const firstName = customerName === "Customer" ? "" : customerName.trim().split(/\s+/)[0];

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
      pintDropIds: cartItems.map((item) => item.id),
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

  const resend = resendClient();
  if (!resend) {
    console.error("Stripe webhook: RESEND_API_KEY missing, no order emails sent.", stockProblems);
    return NextResponse.json({ received: true });
  }

  const { BOOKING_NOTIFICATION_EMAIL } = process.env;
  if (BOOKING_NOTIFICATION_EMAIL) {
    const { error } = await resend.emails
      .send({
        from: fromAddress(),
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
        from: CUSTOMER_FROM,
        to: customerEmail,
        replyTo: siteConfig.replyEmail,
        subject: "Your Adelina pints are confirmed",
        ...brandedEmail({
          preview: `Your order is in: ${itemsSummary}.`,
          paragraphs: [
            `Thank you${firstName ? `, ${firstName}` : ""}. Your order is in: ${itemsSummary}.`,
            "I make these in tiny batches, so there are no set pickup times. I'll reach out to you personally to figure out the best way to get your pints to you.",
            "Any question, just reply to this email: it comes straight to me.",
            "— Leandro",
          ],
        }),
      })
      .catch((error: unknown) => ({ error }));
    if (error) console.error("Stripe webhook: failed to email customer confirmation.", error);
  }

  return NextResponse.json({ received: true });
}

/**
 * A full refund puts the pints back on sale and marks the order Refunded.
 * A partial refund changes nothing here: which pints it covers is Leandro's
 * call, so he adjusts stock in Notion himself.
 */
async function handleRefund(stripe: Stripe, charge: Stripe.Charge) {
  if (!charge.refunded) {
    return NextResponse.json({ received: true, partial: true });
  }

  const paymentIntentId =
    typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntentId) {
    return NextResponse.json({ received: true });
  }

  let session: Stripe.Checkout.Session | undefined;
  try {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
    session = sessions.data[0];
  } catch (error) {
    console.error("Stripe webhook: failed to look up the session for a refund.", error);
    return NextResponse.json({ error: "Failed to look up session." }, { status: 500 });
  }
  // Not a pint shop payment (an invoice, say): nothing to put back.
  const cartItems = session ? parseCartItems(session) : null;
  if (!session || !cartItems) {
    return NextResponse.json({ received: true });
  }

  let order;
  try {
    order = await findOrderForSession(session.id);
  } catch (error) {
    console.error("Stripe webhook: failed to find the order for a refund.", error);
    return NextResponse.json({ error: "Failed to check orders." }, { status: 500 });
  }
  // No order row (deleted by hand) or already handled: leave stock alone.
  if (!order || order.status === "Refunded") {
    return NextResponse.json({ received: true, duplicate: Boolean(order) });
  }

  // Mark first, as with a sale: the Refunded status is what keeps a retry
  // from putting the pints back twice.
  try {
    await markOrderRefunded(order.pageId);
  } catch (error) {
    console.error("Stripe webhook: failed to mark order refunded.", error);
    return NextResponse.json({ error: "Failed to update order." }, { status: 500 });
  }

  const { flavorNames, itemsSummary } = await summarize(cartItems);
  const stockProblems: string[] = [];
  for (let i = 0; i < cartItems.length; i++) {
    const item = cartItems[i];
    try {
      await restockPintDrop(item.id, item.q);
    } catch (error) {
      console.error(`Stripe webhook: failed to restock ${item.id}.`, error);
      stockProblems.push(`STOCK NOT UPDATED: ${flavorNames[i]} ×${item.q} — add it back by hand in Notion.`);
    }
  }

  const resend = resendClient();
  const { BOOKING_NOTIFICATION_EMAIL } = process.env;
  if (resend && BOOKING_NOTIFICATION_EMAIL) {
    const { error } = await resend.emails
      .send({
        from: fromAddress(),
        to: BOOKING_NOTIFICATION_EMAIL,
        subject: `${stockProblems.length ? "[CHECK STOCK] " : ""}Refunded — ${itemsSummary}`,
        text: [
          ...stockProblems,
          ...(stockProblems.length ? [""] : []),
          `Refunded: ${itemsSummary}`,
          `Amount: $${(charge.amount_refunded / 100).toFixed(2)}`,
          stockProblems.length
            ? "The order is marked Refunded in Notion."
            : "The pints are back on sale and the order is marked Refunded in Notion.",
          `Stripe session: ${session.id}`,
        ].join("\n"),
      })
      .catch((error: unknown) => ({ error }));
    if (error) console.error("Stripe webhook: failed to email refund notification.", error);
  } else if (stockProblems.length) {
    console.error("Stripe webhook: restock problems and no email to report them.", stockProblems);
  }

  return NextResponse.json({ received: true });
}
