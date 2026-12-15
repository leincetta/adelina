import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/lib/site-config";
import Link from "next/link";
import Stripe from "stripe";
import { Reveal } from "@/components/Reveal";
import { TrackPurchase } from "@/components/TrackPurchase";
import { getShopSettings } from "@/lib/sanity/queries";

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

  if (!session_id || !process.env.STRIPE_SECRET_KEY) {
    return <ShopSuccessFallback />;
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

  let session: Stripe.Checkout.Session | null = null;
  try {
    // Read straight from Stripe rather than any local write — the webhook
    // that updates inventory/logs the order runs asynchronously and may not
    // have finished by the time the customer lands here. Expanding
    // line_items gets us the purchased flavors/quantities directly from
    // Stripe, without needing the compact metadata blob or another Notion read.
    session = await stripe.checkout.sessions.retrieve(session_id, { expand: ["line_items"] });
  } catch (error) {
    console.error("Shop success page: failed to retrieve Stripe session.", error);
  }

  if (!session || session.status !== "complete") {
    return <ShopSuccessFallback />;
  }

  const pickupWindow = session.metadata?.pickupWindow;
  const pintItems = session.line_items?.data ?? [];
  const { pickupAddress } = await getShopSettings();

  return (
    <div className="pt-32 pb-16 px-5 sm:px-8">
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

          <div className="mt-8 space-y-3 text-content-dim">
            <p>
              <span className="text-content">Window:</span>{" "}
              {pickupWindow || "We'll follow up with the details."}
            </p>
            <p>
              <span className="text-content">Address:</span>{" "}
              {pickupAddress || "We'll follow up with the address."}
            </p>
          </div>

          <p className="mt-8 text-small text-content-dim">
            A confirmation just went to your email.
          </p>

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

function ShopSuccessFallback() {
  return (
    <div className="pt-32 pb-16 px-5 sm:px-8">
      <div className="mx-auto max-w-md text-center">
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">Order confirmed</p>
        <h1 className="mt-4 text-display leading-tight">You&apos;re set.</h1>
        <p className="mt-8 text-content-dim">
          A confirmation is on its way to your email with pickup details.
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
