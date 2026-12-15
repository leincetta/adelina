import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/lib/site-config";
import Link from "next/link";
import { redirect } from "next/navigation";
import Stripe from "stripe";
import { Reveal } from "@/components/Reveal";
import { TrackPurchase } from "@/components/TrackPurchase";
import { ClearCartOnMount } from "@/components/CartContext";

// A receipt, not a page to find: kept out of search.
export const metadata: Metadata = { title: "Order confirmed", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ShopSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  if (!siteConfig.shopOpen) notFound();
  const { session_id } = await searchParams;

  // Only Stripe sends people here, always with a session id.
  if (!session_id) redirect("/shop");

  let session: Stripe.Checkout.Session | null = null;
  if (process.env.STRIPE_SECRET_KEY) {
    try {
      // Read straight from Stripe rather than any local write — the webhook
      // that updates inventory/logs the order runs asynchronously and may not
      // have finished by the time the customer lands here. Expanding
      // line_items gets us the purchased flavors/quantities directly from
      // Stripe, without needing the compact metadata blob or another Notion read.
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      session = await stripe.checkout.sessions.retrieve(session_id, { expand: ["line_items"] });
    } catch (error) {
      console.error("Shop success page: failed to retrieve Stripe session.", error);
    }
  }

  if (!session || session.status !== "complete") {
    return <OrderNotConfirmed />;
  }

  const pintItems = session.line_items?.data ?? [];

  return (
    <div className="pt-32 pb-16 px-5 sm:px-8">
      <ClearCartOnMount />
      <div className="mx-auto max-w-md text-center">
        <TrackPurchase
          transactionId={session.id}
          items={pintItems.map((item) => ({
            item_id: typeof item.price?.product === "string" ? item.price.product : item.id,
            item_name: item.description ?? "Pint",
            price: (item.price?.unit_amount ?? 0) / 100,
            quantity: item.quantity ?? 1,
          }))}
        />
        <Reveal>
          <p className="text-small uppercase tracking-[0.02em] text-content-dim">Order confirmed</p>
          <h1 className="mt-4 text-display leading-tight text-balance">
            Thanks for the order.
          </h1>

          <ul className="mt-8 space-y-2 text-content-dim">
            {pintItems.map((item) => (
              <li key={item.id}>
                {item.quantity} &times; {item.description}
              </li>
            ))}
          </ul>

          <p className="mt-8 text-content-dim">
            Batches are tiny, so there are no set pickup times. Leandro will reach out
            personally to arrange the best way to get your pints to you.
          </p>

          <p className="mt-6 text-small text-content-dim">A receipt is on its way to your email.</p>

          <Link
            href="/shop"
            className="mt-10 inline-block text-small uppercase tracking-[0.02em] border-b border-content/40 pb-1 hover:border-content transition-colors"
          >
            Back to shop
          </Link>
        </Reveal>
      </div>
    </div>
  );
}

/** Shown when Stripe can't confirm the session: never claim an order went through. */
function OrderNotConfirmed() {
  return (
    <div className="pt-32 pb-16 px-5 sm:px-8">
      <div className="mx-auto max-w-md text-center">
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">Order</p>
        <h1 className="mt-4 text-display leading-tight text-balance">We couldn&apos;t confirm this order.</h1>
        <p className="mt-8 text-content-dim">
          If you were charged, your order is safe. Write to{" "}
          <a href={`mailto:${siteConfig.email}`} className="underline underline-offset-4 hover:opacity-60">
            {siteConfig.email}
          </a>{" "}
          and we&apos;ll sort it out.
        </p>
        <Link
          href="/shop"
          className="mt-10 inline-block text-small uppercase tracking-[0.02em] border-b border-content/40 pb-1 hover:border-content transition-colors"
        >
          Back to shop
        </Link>
      </div>
    </div>
  );
}
