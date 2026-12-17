import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { findFlavorForDrop, getActivePintDrops } from "@/lib/shop";
import { getAllFlavors } from "@/lib/sanity/queries";
import { Reveal } from "@/components/Reveal";
import { PintDropCard } from "@/components/PintDropCard";
import { CartProvider } from "@/components/CartContext";
import { CartPanel } from "@/components/CartPanel";
import { Motion } from "@/components/mood/Motion";
import { Rain } from "@/components/mood/Rain";
import { cutoutsForStory, cutoutsOf, cutoutWidth, Deck, flavorCutout, flavorMedia, fruitOf, photosOf } from "@/lib/figma-photos";
import { siteConfig } from "@/lib/site-config";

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
 * tilt a little and step down, the pints' own fruit drifts in the margins
 * (never over a button), and a light rain of photos closes the page.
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
  // The fruit of the flavors on sale (a lemon for lemon sorbet), else two from the shared fruit. Single pieces only.
  // A flavor's own cut-out already sits on its pint's circle, so it isn't
  // repeated in the margin, neither the Notion copy nor the one in Figma
  // (named after the flavor, "Blackberry gelato").
  const cardFlavors = drops.map((d) => findFlavorForDrop(flavors, d.flavorName)).filter((f) => f !== undefined);
  const onCards = new Set(cardFlavors.map((f) => flavorCutout(f.slug)?.src));
  const cardNames = new Set(cardFlavors.map((f) => plain(f.name)));
  const notOnCards = (c: { src: string; name: string }) => !onCards.has(c.src) && !cardNames.has(plain(c.name));
  const own = cutoutsForStory("shop", drops.map((d) => d.flavorName).join(" · ")).filter(
    (c) => !c.tags.includes("many") && notOnCards(c)
  );
  const pool = [
    ...own,
    ...cutoutsOf("vibe").filter((c) => !c.tags.includes("many") && !c.tags.includes("still") && notOnCards(c)),
  ];
  // Two different fruits (not a lemon and a lemon slice).
  const margin = pool.filter((c, i) => pool.findIndex((o) => fruitOf(o) === fruitOf(c)) === i).slice(0, 2);
  const pintsLeft = drops.reduce((sum, d) => sum + d.quantityAvailable, 0);
  const headline =
    pintsLeft === 0 ? "The freezer is empty." : pintsLeft === 1 ? "Last pint." : `${pintsLeft} pints left.`;

  return (
    <CartProvider drops={drops}>
      <div className="overflow-x-clip pb-16">
        <section className="relative z-40 grid gap-10 px-5 pt-28 sm:px-8 md:min-h-svh md:grid-cols-12 md:items-center md:gap-6 md:pt-32 md:pb-12">
          <div className="md:col-span-5">
            <p className="text-small uppercase tracking-[0.02em] text-content-dim">Shop</p>
            <h1 className="mt-3 max-w-[10ch] text-balance text-display leading-[0.86]">{headline}</h1>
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

          {/* Fruit drifting in the margins: under the words on the left and off the top right, never over a button. */}
          {margin[0] && (
            <Motion
              effect="drift"
              speed={0.6}
              rotate={-14}
              className="pointer-events-none absolute left-[22%] top-[74%] hidden md:block"
              style={{ width: cutoutWidth(margin[0]) ?? "7rem" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out */}
              <img src={margin[0].src} alt="" aria-hidden className="w-full" />
            </Motion>
          )}
          {margin[1] && (
            <Motion
              effect="drift"
              speed={-0.8}
              rotate={18}
              className="pointer-events-none absolute right-[2%] top-[14%] hidden md:block"
              style={{ width: cutoutWidth(margin[1]) ?? "6rem" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out */}
              <img src={margin[1].src} alt="" aria-hidden className="w-full" />
            </Motion>
          )}
        </section>

        {/* A light rain to close. Its fruit drifts up as you scroll, so it passes behind the pints (the section above sits higher). */}
        <Rain
          className="mt-16"
          seed={17}
          rows={2}
          photos={moodPhotos}
          deck={new Deck(margin)}
          drawn={false}
          labels={["A pint, lid off", "Packing the pints", "Pickup, Brooklyn", "Pints on ice"]}
        />
      </div>

      <CartPanel />
    </CartProvider>
  );
}
