import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MediaFrame } from "@/components/MediaFrame";
import { FlavorCard } from "@/components/FlavorCard";
import { Reveal } from "@/components/Reveal";
import { Rain } from "@/components/mood/Rain";
import { type FlavorNutrition, cutoutsForStory, Deck, flavorMedia, flavorNutrition, flavorStory } from "@/lib/figma-photos";
import { toneForFlavor } from "@/lib/flavor-tone";
import { absoluteUrl, breadcrumbJsonLd, cardUrl, jsonLd, pageMetadata } from "@/lib/seo";
import {
  getAllFlavors,
  getAllFlavorSlugs,
  getFlavorBySlug,
  getStoriesForFlavor,
} from "@/lib/sanity/queries";
import { storyThemeStyle, storyWhen } from "@/lib/story-theme";

interface FlavorPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await getAllFlavorSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: FlavorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const flavor = await getFlavorBySlug(slug);
  if (!flavor) return {};

  return pageMetadata({
    title: flavor.name,
    description: flavor.shortDescription,
    path: `/flavors/${flavor.slug}`,
    imageAlt: `${flavor.name}, by Adelina`,
  });
}

export default async function FlavorDetailPage({ params }: FlavorPageProps) {
  const { slug } = await params;
  const [flavor, allFlavors, stories] = await Promise.all([
    getFlavorBySlug(slug),
    getAllFlavors(),
    getStoriesForFlavor(slug),
  ]);

  if (!flavor) notFound();

  const more = allFlavors.filter((f) => f.slug !== flavor.slug).slice(0, 4);
  // The flavor's own photos and story, from its "Website" sub-page in Notion:
  // the first photo leads, the rest drift past the story.
  const [lead, ...rest] = flavorMedia(flavor.slug);
  const story = flavorStory(flavor.slug);
  const nutrition = flavorNutrition(flavor.slug);

  const path = `/flavors/${flavor.slug}`;
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MenuItem",
        name: flavor.name,
        description: flavor.shortDescription,
        image: absoluteUrl(cardUrl(path)),
        url: absoluteUrl(path),
        ...(nutrition
          ? {
              nutrition: {
                "@type": "NutritionInformation",
                servingSize: "100 g",
                calories: `${nutrition.per100.kcal} calories`,
                fatContent: `${nutrition.per100.fat} g`,
                saturatedFatContent: `${nutrition.per100.sat} g`,
                carbohydrateContent: `${nutrition.per100.carbs} g`,
                sugarContent: `${nutrition.per100.sugars} g`,
                fiberContent: `${nutrition.per100.fiber} g`,
                proteinContent: `${nutrition.per100.protein} g`,
                sodiumContent: `${nutrition.per100.sodium} mg`,
              },
            }
          : {}),
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Flavors", path: "/flavors" },
        { name: flavor.name, path },
      ]),
    ],
  };

  return (
    <div className="pt-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <section className="relative grid lg:grid-cols-2 min-h-[70vh]">
        <MediaFrame
          src={lead?.src ?? flavor.heroImageUrl}
          alt={flavor.name}
          tone={toneForFlavor(flavor.slug)}
          label={`${flavor.name} — hero`}
          priority
          className="min-h-[45vh] lg:min-h-full"
          sizes="(min-width: 1024px) 50vw, 100vw"
        />

        <div className="flex flex-col justify-center px-5 sm:px-8 lg:px-16 py-16">
          <Reveal>
            <Link
              href="/flavors"
              className="text-small uppercase tracking-[0.02em] text-content-dim hover:text-content transition-colors"
            >
              &larr; Everything I make
            </Link>

            <p className="mt-8 text-small uppercase tracking-[0.02em] text-content-dim">
              {flavor.category === "classic" ? "Classic" : "Experimental"}
            </p>
            <h1 className="mt-3 text-display leading-[0.95] text-balance">
              {flavor.name}
            </h1>

            <p className="mt-6 text-body text-content-dim max-w-md">
              {flavor.shortDescription}
            </p>

            <div className="mt-8 inline-flex items-center gap-3 border border-content/20 px-5 py-3">
              <span className="text-small uppercase tracking-[0.02em] text-content-dim">
                Finishing touch
              </span>
              <span className="text-small">{flavor.finishingTouch}</span>
            </div>

            <p className="mt-10 max-w-md leading-relaxed text-content-dim whitespace-pre-line">
              {flavor.longDescription}
            </p>

            {nutrition && <Nutrition facts={nutrition} />}

            <Link
              href={`/book?${new URLSearchParams({ flavor: flavor.name }).toString()}`}
              className="mt-10 inline-block text-small uppercase tracking-[0.02em] bg-content text-surface px-7 py-4 hover:opacity-80 transition-colors"
            >
              Plan your gelato
            </Link>
          </Reveal>
        </div>
      </section>

      {(story.length > 0 || rest.length > 0) && (
        <Rain
          seed={flavor.slug.length * 17}
          rows={2}
          lane={[27, 73]}
          photos={rest}
          placeholders={false}
          drawn={false}
          deck={new Deck(cutoutsForStory("", `${flavor.name} ${flavor.shortDescription}`))}
          labels={[]}
        >
          {story.length > 0 && (
            <div className="mx-auto max-w-[38ch] text-left">
              <p className="text-small uppercase tracking-[0.02em] text-content-dim">The story</p>
              {story.map((block, i) =>
                block.type === "h" ? (
                  <h2 key={i} className="mt-6 text-balance text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.88]">
                    {block.text}
                  </h2>
                ) : block.type === "quote" ? (
                  <blockquote key={i} className="mt-6 text-balance text-[clamp(1.6rem,3vw,2.4rem)] leading-[1]">
                    “{block.text}”
                  </blockquote>
                ) : (
                  <p key={i} className={`mt-5 text-body ${block.type === "li" ? "pl-4 -indent-4" : ""}`}>
                    {block.type === "li" && "· "}
                    {block.text}
                  </p>
                ),
              )}
            </div>
          )}
        </Rain>
      )}

      {flavor.galleryImageUrls && flavor.galleryImageUrls.length > 0 && (
        <section className="px-5 sm:px-8 py-20">
          <div className="w-full grid grid-cols-2 md:grid-cols-3 gap-4">
            {flavor.galleryImageUrls.map((url, i) => (
              <MediaFrame
                key={url}
                src={url}
                alt={`${flavor.name} gallery image ${i + 1}`}
                tone={toneForFlavor(flavor.slug)}
                className="aspect-square"
              />
            ))}
          </div>
        </section>
      )}

      {stories.length > 0 && (
        <section className="px-5 sm:px-8 py-20">
          <div className="w-full">
            <Reveal>
              <p className="text-small uppercase tracking-[0.02em] text-content-dim border-b border-content/10 pb-4">
                The stories it lived in
              </p>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {stories.map(({ story, note }, i) => (
                <Reveal key={story._id} delay={i * 80}>
                  <Link
                    href={`/stories/${story.slug}`}
                    className="story group flex h-full flex-col justify-between gap-10 p-8 transition-transform duration-500 ease-out hover:-translate-y-1"
                    style={storyThemeStyle(story.theme)}
                  >
                    <p className="text-small uppercase tracking-[0.02em] s-muted">
                      {storyWhen(story)}
                    </p>
                    <div>
                      <p className="s-display leading-[0.9] text-display text-balance">
                        {story.title}
                      </p>
                      {note && (
                        <p className="mt-5 text-small leading-relaxed">
                          <span className="text-small uppercase tracking-[0.02em] mr-2">This time</span>
                          {note}
                        </p>
                      )}
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="px-5 sm:px-8 py-20 bg-surface-soft">
          <div className="w-full">
            <p className="text-small uppercase tracking-[0.02em] text-content-dim">
              More flavors
            </p>
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
              {more.map((f) => (
                <FlavorCard key={f._id} flavor={f} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

const CONTAINS: Record<string, string> = { milk: "milk", egg: "egg", soy: "soy", peanut: "peanuts", nuts: "tree nuts", alcohol: "alcohol" };

/** What's in 100 g, worked out from the recipe, plus the diet labels it earns. */
function Nutrition({ facts }: { facts: FlavorNutrition }) {
  const n = facts.per100;
  const rows: [string, string][] = [
    ["Calories", `${n.kcal}`],
    ["Fat", `${n.fat} g`],
    ["  Saturated", `${n.sat} g`],
    ["Carbohydrates", `${n.carbs} g`],
    ["  Sugars", `${n.sugars} g`],
    ["Fiber", `${n.fiber} g`],
    ["Protein", `${n.protein} g`],
    ["Sodium", `${n.sodium} mg`],
  ];
  return (
    <div className="mt-10 max-w-md">
      {facts.labels.length > 0 && (
        <p className="mb-5 flex flex-wrap gap-2">
          {facts.labels.map((label) => (
            <span key={label} className="rounded-full bg-tinta px-3 py-1 text-small leading-none text-crema">
              {label}
            </span>
          ))}
        </p>
      )}
      <p className="text-small uppercase tracking-[0.02em] text-content-dim">Per 100 g</p>
      <dl className="mt-3 border-t border-content/20 text-small">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between border-b border-content/10 py-1.5">
            <dt className={label.startsWith("  ") ? "pl-4 text-content-dim" : ""}>{label.trim()}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {facts.contains.length > 0 && (
        <p className="mt-3 text-small">Contains {facts.contains.map((c) => CONTAINS[c] ?? c).join(", ")}.</p>
      )}
      <p className="mt-2 text-small text-content-dim">Worked out from the recipe. An estimate, not a lab test.</p>
    </div>
  );
}
