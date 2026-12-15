import type { Metadata } from "next";
import { getActivePintDrops } from "@/lib/shop";
import { getAllFlavors } from "@/lib/sanity/queries";
import { Reveal } from "@/components/Reveal";
import { PintDropCard } from "@/components/PintDropCard";
import { CartProvider } from "@/components/CartContext";
import { CartPanel } from "@/components/CartPanel";
import { MoodBoard } from "@/components/mood/MoodBoard";
import { fillBoard, photoStrip } from "@/lib/mood";
import { photosOf, Picker } from "@/lib/figma-photos";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Shop",
  description: "Pints from the latest Adelina batch — available while they last.",
};

// Live inventory lives in Notion and can change any time a pint sells — never cache this page.
export const dynamic = "force-dynamic";

/**
 * The shop works like a shop: what's left and an "Add to cart" button are
 * visible without scrolling. The mood board photos come after.
 */
export default async function ShopPage() {
  const [drops, flavors] = await Promise.all([getActivePintDrops(), getAllFlavors()]);
  // Pint photos from the "pints" section in Figma, matched by flavor name in the layer name.
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const pintPhotos = photosOf("pints");
  const pintPhoto = (flavor: string) => pintPhotos.find((a) => plain(a.name).includes(plain(flavor)));
  const usedForPints = new Set(drops.map((d) => pintPhoto(d.flavorName)?.src));
  const moodPhotos = new Picker(pintPhotos.filter((a) => !usedForPints.has(a.src)).concat(photosOf("kitchen")));
  const pintsLeft = drops.reduce((sum, d) => sum + d.quantityAvailable, 0);
  const headline =
    pintsLeft === 0 ? "The freezer is empty." : pintsLeft === 1 ? "Last pint." : `${pintsLeft} pints left.`;

  return (
    <CartProvider>
      <div className="overflow-x-clip pb-16">
        <section className="grid gap-10 px-5 pt-28 sm:px-8 md:min-h-svh md:grid-cols-12 md:items-center md:gap-6 md:pt-32 md:pb-12">
          <div className="md:col-span-5">
            <p className="text-small uppercase tracking-[0.02em] text-content-dim">Shop</p>
            <h1 className="mt-3 max-w-[10ch] text-balance text-display leading-[0.86]">{headline}</h1>
            {pintsLeft > 0 ? (
              <>
                <p className="mt-6 max-w-[32ch] text-body">
                  This batch, while it lasts. Add your pints, pick a pickup window, pay. That&apos;s it.
                </p>
                <ol className="mt-8 hidden space-y-2 text-small md:block uppercase tracking-[0.02em] text-content-dim">
                  <li>1 · Add to cart</li>
                  <li>2 · Pick a pickup window in Brooklyn</li>
                  <li>3 · Pay and pick up</li>
                </ol>
              </>
            ) : (
              <>
                <p className="mt-6 max-w-[32ch] text-body">
                  Pints come out in small batches and go fast. The next drop goes up on Instagram first.
                </p>
                <a
                  href={siteConfig.instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-8 inline-block bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:bg-cherry"
                >
                  Follow {siteConfig.instagramHandle}
                </a>
              </>
            )}
          </div>

          {drops.length > 0 && (
            <div id="pints" className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 md:col-span-7">
              {drops.map((drop, i) => {
                const flavor = flavors.find((f) => f.name === drop.flavorName);
                return (
                  <Reveal key={drop.notionPageId} delay={i * 80}>
                    <PintDropCard drop={drop} flavor={flavor} imageUrl={flavor?.heroImageUrl ?? pintPhoto(drop.flavorName)?.src} />
                  </Reveal>
                );
              })}
            </div>
          )}
        </section>

        <MoodBoard
          className="mt-24 md:mt-32"
          // No falling fruit here: it would drift up over the pints and the cart button.
          board={fillBoard({ ...photoStrip(["A pint, lid off", "Packing the pints", "Pickup, Brooklyn"], [], true), things: [] }, moodPhotos)}
        />
      </div>

      <CartPanel />
    </CartProvider>
  );
}
