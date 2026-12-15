import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { absoluteUrl, breadcrumbJsonLd, cardUrl, jsonLd, ORGANIZATION_ID, pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Pile, type PileItem } from "@/components/mood/Pile";
import { cutoutTile, partTile, photoTile } from "@/components/mood/PileTiles";
import { StackScene } from "@/components/mood/Scenes";
import { type Asset, cutoutsForStory, dealStoryMedia, Picker, storyCutouts } from "@/lib/figma-photos";
import { storyFruitText, storyThemeStyle, storyWhen } from "@/lib/story-theme";
import { getAllStories, getStoryBySlug } from "@/lib/sanity/queries";

interface StoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const stories = await getAllStories();
  return stories.map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const story = await getStoryBySlug(slug);
  if (!story) return {};

  return pageMetadata({
    title: story.title,
    description: story.dek,
    path: `/stories/${story.slug}`,
    type: "article",
    publishedTime: story.date,
    imageAlt: `${story.title}: a story from Adelina`,
  });
}

/** The first paragraph of a chapter: the page shows a line of context, the photos do the rest. */
function firstParagraph(body: string): string | undefined {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find(Boolean);
}

/**
 * A story page is laid out like the home, but only with this story: its
 * title, then a loose masonry of its photos (in their own shapes) and its
 * words (the moment, each chapter, the pull quote). Then the zine, the
 * flavors, and an invitation to make one.
 */
export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const [story, allStories] = await Promise.all([getStoryBySlug(slug), getAllStories()]);
  if (!story) notFound();

  const others = allStories.filter((s) => s.slug !== story.slug).slice(0, 3);
  const bookHref = story.flavors.length
    ? `/book?${new URLSearchParams(story.flavors.map((l) => ["flavor", l.flavor.name])).toString()}`
    : "/book";
  const accent = story.theme.accent;

  // The story's photos and videos: from its Notion page, each part of the page
  // getting what was dropped under it (or its Figma section, if Notion has
  // none). Only its own fruit: the home mixes everything; a story keeps to its own.
  // Each rain on the page, in order; every photo goes to one of them only.
  const parts = ["opening", ...(story.punctum ? ["punctum"] : []), ...story.chapters.map((_, i) => i), ...(story.pullQuote ? ["quote"] : [])];
  // The flavor cards near the end get photos of their own, set aside first.
  const { hands, kept } = dealStoryMedia(story.slug, parts, story.flavors.length);
  const media = (part: string | number) => hands[parts.indexOf(part)] ?? [];
  const pick = new Picker(kept);
  const chapters = story.chapters.map((chapter) => ({
    label: chapter.label,
    heading: chapter.heading ?? chapter.label ?? story.title,
    body: firstParagraph(chapter.body),
  }));

  const flavorPhotos = story.flavors.map(() => pick.take("1/1")?.src);

  const path = `/stories/${story.slug}`;
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: story.title,
        description: story.dek,
        datePublished: story.date,
        image: absoluteUrl(cardUrl(path)),
        url: absoluteUrl(path),
        mainEntityOfPage: absoluteUrl(path),
        inLanguage: "en-US",
        author: { "@type": "Person", name: siteConfig.chef },
        publisher: { "@id": ORGANIZATION_ID },
        ...(story.place ? { contentLocation: { "@type": "Place", name: story.place } } : {}),
        about: story.flavors.map((l) => ({ "@type": "MenuItem", name: l.flavor.name, url: absoluteUrl(`/flavors/${l.flavor.slug}`) })),
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Stories", path: "/stories" },
        { name: story.title, path },
      ]),
    ],
  };

  // Its own cut-outs (then its fruit) on bright circles, one after every third photo, among the rectangles.
  const cutouts = [...storyCutouts(story.slug), ...cutoutsForStory(story.slug, storyFruitText(story))].filter(
    // Not small things that come by the handful (pistachios, blackberries): a whole circle of one is a giant.
    (c) => !c.tags.includes("many"),
  );
  let n = 0;
  let c = 0;
  const photos = (list: Asset[]) =>
    list
      .filter((p) => p.src && !p.cutout)
      .flatMap((p) => {
        const tile = photoTile(p, n++);
        return n % 3 === 0 && cutouts.length ? [tile, cutoutTile(cutouts[c % cutouts.length], c++)] : [tile];
      });
  const pile: PileItem[] = [
    ...photos(media("opening")),
    ...(story.punctum ? [partTile("punctum", story.punctum, []), ...photos(media("punctum"))] : []),
    ...chapters.flatMap((c, i) => [partTile(`chapter-${i}`, c.heading, c.body ? [c.body] : []), ...photos(media(i))]),
    ...(story.pullQuote ? [partTile("quote", `“${story.pullQuote}”`, []), ...photos(media("quote"))] : []),
  ];

  return (
    <article className="story overflow-x-clip pb-16" style={storyThemeStyle(story.theme)} data-header-tone="dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      {/* The opening: where and when, the title and who was there, straight and plain on the cream. */}
      <header className="mx-auto max-w-5xl px-6 pt-36 pb-[8vw] text-center sm:px-10 md:pt-44">
        <p className="text-small uppercase tracking-[0.02em] s-muted">{[storyWhen(story), story.place].filter(Boolean).join(" · ")}</p>
        <h1 className="s-display mx-auto mt-4 max-w-[16ch] text-balance text-display leading-[0.86]">{story.title}</h1>
        {story.dek && <p className="mx-auto mt-6 max-w-[40ch] text-body">{story.dek}</p>}
        {story.people.length > 0 && (
          <p className="mt-6 text-small uppercase tracking-[0.02em] s-muted">With {story.people.map((p) => p.name).join(", ")}</p>
        )}
      </header>

      {/* Then the story as a loose masonry, like the home: its photos in their own shapes, its punctum, each chapter with its own photos after it, the quote. Nothing touches. */}
      <Pile items={pile} />

      {story.inside.length > 0 && (
        <section className="mt-32 px-5 sm:px-8">
          <p className="max-w-[22ch] text-balance text-display leading-[0.9]">
            {story.inside.map((part) => part.name).join(" · ")}
          </p>
        </section>
      )}

      {story.flavors.length > 0 && (
        <div className="mt-32 md:mt-48">
          <StackScene
            cards={story.flavors.map(({ flavor, note }, i) => ({
              title: flavor.name,
              body: note ?? flavor.shortDescription,
              href: `/flavors/${flavor.slug}`,
              cta: "Every story with this flavor",
              label: `${flavor.name}, served`,
              src: flavorPhotos[i],
              accent,
            }))}
          />
        </div>
      )}

      <section className="mt-32 px-5 text-center sm:px-8 md:mt-48">
        <h2 className="s-display mx-auto max-w-[14ch] text-balance text-display leading-[0.86]">
          {story.tasteHeading ?? "Want to taste it?"}
        </h2>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href={bookHref} className="s-button px-7 py-4 text-small uppercase tracking-[0.02em]">
            Plan your gelato
          </Link>
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            className="s-button-ghost px-7 py-4 text-small uppercase tracking-[0.02em]"
          >
            Follow {siteConfig.instagramHandle}
          </a>
        </div>
      </section>

      <nav className="mt-32 flex flex-wrap items-baseline justify-between gap-6 border-t s-rule px-5 pt-8 sm:px-8">
        <Link href="/stories" className="text-small uppercase tracking-[0.02em] s-muted underline-offset-4 hover:underline">
          &larr; All stories
        </Link>
        {others.length > 0 && (
          <ul className="flex flex-wrap gap-6">
            {others.map((s) => (
              <li key={s.slug}>
                <Link href={`/stories/${s.slug}`} className="text-small uppercase tracking-[0.02em] underline-offset-4 hover:underline">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </article>
  );
}
