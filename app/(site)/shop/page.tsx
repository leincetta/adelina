import type { Metadata } from "next";
import { findFlavorForDrop, getActivePintDrops } from "@/lib/shop";
import { getAllFlavors } from "@/lib/sanity/queries";
import { Reveal } from "@/components/Reveal";
import { PintDropCard } from "@/components/PintDropCard";
import { CartProvider } from "@/components/CartContext";
import { CartPanel } from "@/components/CartPanel";

export const metadata: Metadata = {
  title: "Shop",
  description: "Pints from the latest Adelina batch — available while they last.",
};

// Live inventory lives in Notion and can change any time a pint sells — never cache this page.
export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const [drops, flavors] = await Promise.all([getActivePintDrops(), getAllFlavors()]);

  return (
    <CartProvider drops={drops}>
      <div className="pt-32 pb-28 px-5 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.35em] text-bone-dim">Shop</p>
            <h1 className="mt-3 text-5xl sm:text-6xl uppercase leading-none text-balance">
              This batch, while it lasts.
            </h1>
            <p className="mt-6 max-w-xl text-bone-dim">
              Whatever&apos;s in the case right now. Batches are tiny, so there are no
              set pickup times: after you check out, Leandro reaches out personally to
              arrange getting your pints to you.
            </p>
          </Reveal>

          {drops.length === 0 ? (
            <Reveal delay={150} className="mt-20 text-bone-dim">
              <p>
                Nothing in the case right now — check back soon, or{" "}
                <a href="/join" className="underline underline-offset-4 hover:text-bone">
                  join the Pint Club
                </a>{" "}
                to hear about the next drop first.
              </p>
            </Reveal>
          ) : (
            <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-14">
              {drops.map((drop, i) => {
                const flavor = findFlavorForDrop(flavors, drop.flavorName);
                return (
                  <Reveal key={drop.notionPageId} delay={i * 80}>
                    <PintDropCard drop={drop} flavor={flavor} />
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <CartPanel />
    </CartProvider>
  );
}
