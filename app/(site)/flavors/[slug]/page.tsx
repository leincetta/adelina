import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MediaFrame } from "@/components/MediaFrame";
import { FlavorCard } from "@/components/FlavorCard";
import { Reveal } from "@/components/Reveal";
import { toneForFlavor } from "@/lib/flavor-tone";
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

  return {
    title: flavor.name,
    description: flavor.shortDescription,
    openGraph: {
      title: `${flavor.name} — Adelina`,
      description: flavor.shortDescription,
      images: flavor.heroImageUrl ? [{ url: flavor.heroImageUrl }] : undefined,
    },
  };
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

  return (
    <div className="pt-24">
      <section className="relative grid lg:grid-cols-2 min-h-[70vh]">
        <MediaFrame
          src={flavor.heroImageUrl}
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
              href="/story#what-i-make"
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

            <Link
              href={`/book?${new URLSearchParams({ flavor: flavor.name }).toString()}`}
              className="mt-10 inline-block text-small uppercase tracking-[0.02em] bg-content text-surface px-7 py-4 hover:bg-cherry hover:text-bone transition-colors"
            >
              Plan your gelato
            </Link>
          </Reveal>
        </div>
      </section>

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
