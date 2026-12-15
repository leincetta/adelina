import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MoodBoard } from "@/components/mood/MoodBoard";
import { GalleryScene, SplitScene, StackScene, WordsScene, ZoomScene } from "@/components/mood/Scenes";
import { heroBoard, storyObjects, textBoard } from "@/lib/mood";
import { STORY_LORE } from "@/lib/lore";
import { storyThemeStyle, storyWhen } from "@/lib/story-theme";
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
 * A story page is a mood board: the title over a pile of photos, then each
 * chapter as its own board (a heading, one paragraph, five photos), the pull
 * quote, the flavors as big names with the gelato sliding onto a photo, and
 * an invitation to make one.
 */
export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const [story, allStories] = await Promise.all([getStoryBySlug(slug), getAllStories()]);
  if (!story) notFound();

  const others = allStories.filter((s) => s.slug !== story.slug).slice(0, 3);
  const bookHref = story.flavors.length
    ? `/book?${new URLSearchParams(story.flavors.map((l) => ["flavor", l.flavor.name])).toString()}`
    : "/book";
  const objects = storyObjects(story.slug);
  const captions = (STORY_LORE[story.slug] ?? []).map((i) => i.caption).filter((c): c is string => Boolean(c));
  const accent = story.theme.accent;

  /** This page on the Figma Assets page. */
  const page = `stories/${story.slug}`;
  const hero = heroBoard(
    story.title,
    story.dek,
    [captions[0] ?? "The table", "A scoop up close", captions[1] ?? "The people", "A detail"],
    objects,
    { kicker: [storyWhen(story), story.place].filter(Boolean).join(" · "), accent },
  );
  if (story.heroImageUrl && hero.tiles[1].type === "photo") hero.tiles[1].src = story.heroImageUrl;

  return (
    <article className="story overflow-x-clip pb-32" style={storyThemeStyle(story.theme)} data-header-tone="dark">
      <div className="pt-28">
        <MoodBoard board={hero} scope={`${page} / Opening`} />
      </div>

      {story.people.length > 0 && (
        <p className="mt-20 px-5 text-small uppercase tracking-[0.02em] s-muted sm:px-8">
          With {story.people.map((p) => p.name).join(", ")}
        </p>
      )}

      <ZoomScene
        kicker={[storyWhen(story), story.place].filter(Boolean).join(" · ")}
        label={captions[0] ?? "The whole table"}
        src={story.heroImageUrl}
        scope={`${page} / Zoom`}
        title={story.place ?? story.title}
        body={story.punctum}
      />

      {story.chapters.map((chapter, i) => {
        const labels = [chapter.imageCaption ?? "The moment", "The people", "The gelato", "A detail", story.place ?? "The place"];
        const heading = chapter.heading ?? chapter.label ?? story.title;
        // Chapters alternate: a board, then a split screen with the words fixed and the photos passing.
        return i % 2 === 1 ? (
          <div key={i} className="mt-32 md:mt-48">
            <SplitScene kicker={chapter.label} title={heading} body={firstParagraph(chapter.body)} labels={labels.slice(0, 3)} flip={i % 4 === 3} scope={`${page} / Chapter ${i + 1}`} />
          </div>
        ) : (
          <MoodBoard
            key={i}
            className="mt-32 md:mt-48"
            scope={`${page} / Chapter ${i + 1}`}
            board={textBoard({ kicker: chapter.label, title: heading, body: firstParagraph(chapter.body) }, labels, objects, {
              flip: i % 4 === 2,
              accent,
              src: chapter.imageUrl,
            })}
          />
        );
      })}

      {story.pullQuote && (
        <div className="mt-32 md:mt-48">
          <WordsScene text={`“${story.pullQuote}”`} />
        </div>
      )}

      <GalleryScene
        kicker="The rest of the roll"
        title="What the night looked like."
        scope={`${page} / Gallery`}
        items={["Arriving", "The first scoop", "Seconds", "Somebody laughing", "What was left", "Leaving"].map((label) => ({ label }))}
      />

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
            scope={`${page} / Flavors`}
            cards={story.flavors.map(({ flavor, note }, i) => ({
              kicker: story.flavors.length === 1 ? "The flavor" : `Flavor ${i + 1} of ${story.flavors.length}`,
              title: flavor.name,
              body: note ?? flavor.shortDescription,
              href: `/flavors/${flavor.slug}`,
              cta: "Every story with this flavor",
              label: `${flavor.name}, served`,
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
          <Link href="/join" className="s-button-ghost px-7 py-4 text-small uppercase tracking-[0.02em]">
            Hear about the next one
          </Link>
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
