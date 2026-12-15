import type { CSSProperties } from "react";
import Link from "next/link";
import { LoreObject } from "@/components/lore/LoreObject";
import { DEFAULT_LORE, STORY_LORE } from "@/lib/lore";
import { headerTone, storyThemeStyle, storyWhen } from "@/lib/story-theme";
import type { Story } from "@/lib/types";

/** One story on the home page: a full-width field of its color, its punctum, and its lore floating beside it. */
export function LoreStorySection({ story, flip }: { story: Story; flip: boolean }) {
  const items = STORY_LORE[story.slug] ?? DEFAULT_LORE;

  return (
    <section
      className="story relative overflow-hidden transition-colors duration-700"
      // Transparent: the page behind changes color as you scroll (see ScrollColor).
      // Text follows the page's current color too, so it never sits on the wrong background mid-change.
      style={{
        ...storyThemeStyle(story.theme),
        "--s-fg": `var(--scroll-fg, ${story.theme.foreground})`,
        background: "transparent",
      } as CSSProperties}
      data-scroll-bg={story.theme.background}
      data-scroll-fg={story.theme.foreground}
      data-scroll-tone={headerTone()}
    >
      <div
        className={`grid w-full items-center gap-10 px-5 py-20 sm:px-10 md:min-h-[100svh] md:grid-cols-2 md:gap-6 md:py-28 ${
          flip ? "md:[&>*:first-child]:order-2" : ""
        }`}
      >
        <div className={`relative z-10 ${flip ? "md:text-right md:justify-self-end" : ""}`}>
          <p className="text-small uppercase tracking-[0.02em] s-muted">
            Story &nbsp;·&nbsp; {storyWhen(story)}
            {story.place && <> &nbsp;·&nbsp; {story.place}</>}
          </p>
          <h2 className="s-display mt-5 max-w-[16ch] text-balance text-display leading-[0.86] md:inline-block">
            {story.title}
          </h2>
          {story.punctum && (
            <p className={`mt-8 max-w-md text-body leading-[1.05] tracking-[-0.02em] ${flip ? "md:ml-auto" : ""}`}>{story.punctum}</p>
          )}
          <Link
            href={`/stories/${story.slug}`}
            className="mt-8 inline-block text-small uppercase tracking-[0.02em] border-b border-current pb-1 transition-opacity hover:opacity-70"
          >
            Read the story &rarr;
          </Link>
        </div>

        <div className="relative aspect-square w-full justify-self-center">
          {items.map((item, i) => (
            <LoreObject key={i} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
