import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { notFound } from "next/navigation";
import { Rain } from "@/components/mood/Rain";
import { StackScene } from "@/components/mood/Scenes";
import { Zine } from "@/components/mood/Zine";
import { cutoutsForStory, Deck, handwritingOf, Picker, photosOf } from "@/lib/figma-photos";
import { STORY_LORE } from "@/lib/lore";
import { ZINE_MARKS } from "@/lib/zine";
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

  return {
    title: story.title,
    description: story.dek,
    openGraph: {
      title: `${story.title} — Adelina`,
      description: story.dek,
      images: story.heroImageUrl ? [{ url: story.heroImageUrl }] : undefined,
    },
  };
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

  // The story's own section on the Figma Assets page: its photos, and only
  // its own fruit (the home mixes everything; a story keeps to its own).
  const pick = new Picker(photosOf(story.slug));
  const photos = photosOf(story.slug);
  const fruit = cutoutsForStory(story.slug, storyFruitText(story));
  // One deck for the page, so a fruit doesn't fall twice before the others have.
  const cutouts = new Deck(fruit);
  const labels = [captions[0] ?? "The table", "A scoop up close", captions[1] ?? "The people", "A detail", story.place ?? "The place", "The first bite"];
  const polaroids = captions.length ? captions : [storyWhen(story), story.place ?? story.title];
  const seed = [...story.slug].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 997;
  // Every rain on the page: this story's photos and fruit, and nothing drawn.
  const rain = { photos, deck: cutouts, labels, captions: polaroids, drawn: false };
  const chapters = story.chapters.map((chapter) => ({
    label: chapter.label,
    heading: chapter.heading ?? chapter.label ?? story.title,
    body: firstParagraph(chapter.body),
  }));

  const flavorPhotos = story.flavors.map(() => pick.take("1/1")?.src);
  // The zine spread (the recipe in your hand, photos on paper, notes on the photos). Trying it on Sala first.
  const marks = ZINE_MARKS[story.slug];
  const zine = Boolean(marks) && story.inside.length > 0;
  const zinePhotos = zine
    ? ([
        { label: "Before", asset: pick.take("4/3"), marks: marks[0] },
        { label: "The host", asset: pick.take("3/4", "tall"), marks: marks[1] },
        { label: "The table", asset: pick.take("4/5"), marks: marks[2] },
        { label: "The pints", asset: pick.take("4/3"), marks: marks[3] },
        { label: "Two scoops each", asset: pick.take("4/5"), marks: marks[4] },
      ] as const)
    : undefined;

  return (
    <article className="story overflow-x-clip pb-16" style={storyThemeStyle(story.theme)} data-header-tone="dark">
      {/* The pile at the bottom drops only this story's fruit too (components/mood/FruitPile). */}
      <div hidden data-pile={JSON.stringify(fruit.map((c) => c.src))} />
      {/* Like the home: a rain of this story's photos and fruit, with its lines holding still as it falls past. */}
      <Rain {...rain} seed={seed} rows={3}>
        <p className="text-small uppercase tracking-[0.02em] s-muted">{[storyWhen(story), story.place].filter(Boolean).join(" · ")}</p>
        <h1 className="s-display mx-auto mt-4 max-w-[14ch] text-balance text-display leading-[0.86]">{story.title}</h1>
        {story.dek && <p className="mx-auto mt-6 max-w-[34ch] text-body">{story.dek}</p>}
        {story.people.length > 0 && (
          <p className="mt-6 text-small uppercase tracking-[0.02em] s-muted">With {story.people.map((p) => p.name).join(", ")}</p>
        )}
      </Rain>

      {story.punctum && (
        <Rain {...rain} seed={seed + 11}>
          <h2 className="s-display mx-auto max-w-[16ch] text-balance text-display leading-[0.86]">{story.punctum}</h2>
        </Rain>
      )}

      {/* A chapter is a paragraph to read: it sits in a clear lane on the cream, with the rain on both sides. */}
      {chapters.map((c, i) => (
        <Rain key={i} {...rain} seed={seed + 23 * (i + 2)} rows={3} lane={[27, 73]}>
          <div className="mx-auto max-w-[38ch] text-left">
            {c.label && <p className="text-small uppercase tracking-[0.02em] s-muted">{c.label}</p>}
            <h2 className="s-display mt-3 text-balance text-[clamp(2rem,4.5vw,3.6rem)] leading-[0.9]">{c.heading}</h2>
            {c.body && <p className="mt-5 text-body">{c.body}</p>}
          </div>
        </Rain>
      ))}

      {story.pullQuote && (
        <Rain {...rain} seed={seed + 97}>
          <p className="s-display mx-auto max-w-[18ch] text-balance text-display leading-[0.9]">&ldquo;{story.pullQuote}&rdquo;</p>
        </Rain>
      )}

      {zine && zinePhotos && (
        <div className="mt-32 md:mt-48">
          <Zine
            title={story.flavors.map((l) => l.flavor.name).join(" and ") || story.title}
            subtitle={story.place ?? storyWhen(story)}
            recipe={story.inside}
            aside={story.punctum}
            note={story.flavors.map((l) => l.note).filter(Boolean).join(" ")}
            notes={handwritingOf(story.slug)}
            photos={[...zinePhotos]}
          />
        </div>
      )}

      {!zine && story.inside.length > 0 && (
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
