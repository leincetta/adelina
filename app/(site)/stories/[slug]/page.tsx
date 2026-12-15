import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { absoluteUrl, breadcrumbJsonLd, cardUrl, jsonLd, ORGANIZATION_ID, pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { Rain } from "@/components/mood/Rain";
import { StackScene } from "@/components/mood/Scenes";
import { cutoutsForStory, dealStoryMedia, Deck, Picker } from "@/lib/figma-photos";
import { STORY_LORE } from "@/lib/lore";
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
 * A story page rains like the home, but only with this story: its photos
 * and its fruit fall past while its lines hold still (the title, the moment,
 * each chapter, the pull quote). Then the zine, the flavors, and an
 * invitation to make one.
 */
export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const [story, allStories] = await Promise.all([getStoryBySlug(slug), getAllStories()]);
  if (!story) notFound();

  const others = allStories.filter((s) => s.slug !== story.slug).slice(0, 3);
  const bookHref = story.flavors.length
    ? `/book?${new URLSearchParams(story.flavors.map((l) => ["flavor", l.flavor.name])).toString()}`
    : "/book";
  const captions = (STORY_LORE[story.slug] ?? []).map((i) => i.caption).filter((c): c is string => Boolean(c));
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
  const fruit = cutoutsForStory(story.slug, storyFruitText(story));
  // One deck for the page, so a fruit doesn't fall twice before the others have.
  const cutouts = new Deck(fruit);
  const labels = [captions[0] ?? "The table", "A scoop up close", captions[1] ?? "The people", "A detail", story.place ?? "The place", "The first bite"];
  const seed = [...story.slug].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 997;
  // Every rain on the page: this story's photos and fruit, and nothing drawn.
  // Gray stand-ins only while the story has no photos at all.
  const rain = { deck: cutouts, labels, drawn: false, placeholders: hands.flat().length + kept.length === 0 };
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

  return (
    <article className="story overflow-x-clip pb-16" style={storyThemeStyle(story.theme)} data-header-tone="dark">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      {/* Like the home: a rain of this story's photos and fruit, with its lines holding still as it falls past. */}
      <Rain {...rain} photos={media("opening")} seed={seed} rows={3}>
        <p className="text-small uppercase tracking-[0.02em] s-muted">{[storyWhen(story), story.place].filter(Boolean).join(" · ")}</p>
        <h1 className="s-display mx-auto mt-4 max-w-[14ch] text-balance text-display leading-[0.86]">{story.title}</h1>
        {story.dek && <p className="mx-auto mt-6 max-w-[34ch] text-body">{story.dek}</p>}
        {story.people.length > 0 && (
          <p className="mt-6 text-small uppercase tracking-[0.02em] s-muted">With {story.people.map((p) => p.name).join(", ")}</p>
        )}
      </Rain>

      {story.punctum && (
        <Rain {...rain} photos={media("punctum")} seed={seed + 11}>
          <h2 className="s-display mx-auto max-w-[16ch] text-balance text-display leading-[0.86]">{story.punctum}</h2>
        </Rain>
      )}

      {/* A chapter is a paragraph to read: it sits in a clear lane on the cream, with the rain on both sides. */}
      {chapters.map((c, i) => (
        <Rain key={i} {...rain} photos={media(i)} seed={seed + 23 * (i + 2)} rows={3} lane={[27, 73]}>
          <div className="mx-auto max-w-[38ch] text-left">
            {c.label && <p className="text-small uppercase tracking-[0.02em] s-muted">{c.label}</p>}
            <h2 className="s-display mt-3 text-balance text-[clamp(2rem,4.5vw,3.6rem)] leading-[0.9]">{c.heading}</h2>
            {c.body && <p className="mt-5 text-body">{c.body}</p>}
          </div>
        </Rain>
      ))}

      {story.pullQuote && (
        <Rain {...rain} photos={media("quote")} seed={seed + 97}>
          <p className="s-display mx-auto max-w-[18ch] text-balance text-display leading-[0.9]">&ldquo;{story.pullQuote}&rdquo;</p>
        </Rain>
      )}

      {story.inside.length > 0 && (
        <section className="mt-32 px-5 sm:px-8">
          <p className="text-small uppercase tracking-[0.02em] s-muted">What&apos;s inside</p>
          <p className="mt-4 max-w-[22ch] text-balance text-display leading-[0.9]">
            {story.inside.map((part) => part.name).join(" · ")}
          </p>
        </section>
      )}

      {story.flavors.length > 0 && (
        <div className="mt-32 md:mt-48">
          <StackScene
            cards={story.flavors.map(({ flavor, note }, i) => ({
              kicker: story.flavors.length === 1 ? "The flavor" : `Flavor ${i + 1} of ${story.flavors.length}`,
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
