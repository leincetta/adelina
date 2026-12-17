import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { findFlavorForDrop, getActivePintDrops } from "@/lib/shop";
import { getAllFlavors } from "@/lib/sanity/queries";
import { Reveal } from "@/components/Reveal";
import { PintDropCard } from "@/components/PintDropCard";
import { CartProvider } from "@/components/CartContext";
import { CartPanel } from "@/components/CartPanel";
import { Pile } from "@/components/mood/Pile";
import { photoTile } from "@/components/mood/PileTiles";
import { flavorCutout, flavorMedia, photosOf } from "@/lib/figma-photos";
import { siteConfig } from "@/lib/site-config";
import { WordChain } from "@/components/mood/WordChain";

export const metadata: Metadata = pageMetadata({
  title: "Shop",
  description: "Pints from the latest Adelina batch — available while they last.",
  path: "/shop",
  imageAlt: "Adelina pints, from the latest batch",
});

// Live inventory lives in Notion and can change any time a pint sells — never cache this page.
export const dynamic = "force-dynamic";

/**
 * The shop works like a shop: what's left and an "Add to cart" button are
 * visible without scrolling, and everything you click or type stays straight
 * and still. The home's feeling comes in lightly around it: the pint photos
 * tilt a little and step down, and a still grid of photos closes the page.
 * No fruit at all: a lemon next to a Blackberry pint would be confusing.
 */
export default async function ShopPage() {
  if (!siteConfig.shopOpen) notFound();
  const [drops, flavors] = await Promise.all([getActivePintDrops(), getAllFlavors()]);
  // Pint photos from the "pints" section in Figma, matched by flavor name in the layer name.
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const pintPhotos = photosOf("pints");
  const pintPhoto = (flavor: string) => pintPhotos.find((a) => plain(a.name).includes(plain(flavor)));
  const usedForPints = new Set(drops.map((d) => pintPhoto(d.flavorName)?.src));
  const moodPhotos = pintPhotos.filter((a) => !usedForPints.has(a.src)).concat(photosOf("kitchen"));
  const pintsLeft = drops.reduce((sum, d) => sum + d.quantityAvailable, 0);
  const headline =
    pintsLeft === 0 ? "The freezer is empty." : pintsLeft === 1 ? "Last pint." : `${pintsLeft} pints left.`;

  return (
    <CartProvider drops={drops}>
      <div className="overflow-x-clip pt-36 pb-16 md:pt-44">
        {/* The title as a chain, sliding as you scroll, like the home's words. */}
        <WordChain word="Shop" as="h1" />
        <section className="relative z-40 grid gap-10 px-5 pt-[10vw] sm:px-8 md:grid-cols-12 md:items-center md:gap-6 md:pt-[5vw] md:pb-12">
          <div className="md:col-span-5">
            <h2 className="max-w-[10ch] text-balance text-display leading-[0.86]">{headline}</h2>
            {pintsLeft > 0 ? (
              <>
                <p className="mt-6 max-w-[32ch] text-body">
                  This batch, while it lasts. Batches are tiny, so there are no set pickup times: after you check out, Leandro reaches out personally to get your pints to you.
                </p>
                <ol className="mt-8 hidden space-y-2 text-small md:block uppercase tracking-[0.02em] text-content-dim">
                  <li>1 · Add to cart</li>
                  <li>2 · Pay</li>
                  <li>3 · Leandro writes to arrange your pints</li>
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
                  className="mt-8 inline-block bg-tinta px-8 py-4 text-small uppercase tracking-[0.02em] text-crema transition-colors hover:opacity-80"
                >
                  Follow {siteConfig.instagramHandle}
                </a>
              </>
            )}
          </div>

          {drops.length > 0 && (
            // Not a perfect row: every other pint steps down, and each photo leans its own way.
            <div id="pints" className="relative z-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 md:col-span-7">
              {drops.map((drop, i) => {
                const flavor = findFlavorForDrop(flavors, drop.flavorName);
                return (
                  <Reveal key={drop.notionPageId} delay={i * 80} className={i % 2 === 1 ? "sm:mt-20" : ""}>
                    <PintDropCard
                      drop={drop}
                      flavor={flavor}
                      imageUrl={
                        flavor?.heroImageUrl ??
                        pintPhoto(drop.flavorName)?.src ??
                        (flavor ? flavorMedia(flavor.slug)[0]?.src : undefined)
                      }
                      cutoutUrl={flavor ? flavorCutout(flavor.slug)?.src : undefined}
                      tilt={[-1.6, 1.8, -1, 1.3][i % 4]}
                    />
                  </Reveal>
                );
              })}
            </div>
          )}

        </section>

        {/* A still grid of photos to close: pints, packing, the kitchen. */}
        {moodPhotos.length > 0 && (
          <div className="mt-[12vw] md:mt-[8vw]">
            <Pile items={moodPhotos.slice(0, 6).map((photo, i) => photoTile(photo, i))} />
          </div>
        )}
      </div>

      <CartPanel />
    </CartProvider>
  );
}
