import Link from "next/link";
import { storyThemeStyle, storyWhen } from "@/lib/story-theme";
import type { Story } from "@/lib/types";

/**
 * Every story is a scoop, stacked in a cup. Newest on top, the first one at
 * the bottom. Each scoop is painted in its story's colors and carries its
 * punctum: the small detail that brings the moment back.
 */
export function ScoopTower({ stories }: { stories: Story[] }) {
  const count = stories.length;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center">
      {/* The empty scoop on top: the next story. */}
      <Link
        href="/book"
        className="group relative flex w-[88%] min-h-44 flex-col items-center justify-center rounded-t-[12rem] rounded-b-[45%] border border-dashed border-content/30 px-10 pt-10 pb-16 text-center transition-colors hover:border-content/60"
        style={{ zIndex: count + 2 }}
      >
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">Next</p>
        <p className="mt-2 text-body leading-tight">The next scoop could be yours.</p>
        <p className="mt-3 text-small uppercase tracking-[0.02em] text-content-dim group-hover:text-content">
          Tell me your story &rarr;
        </p>
      </Link>

      {stories.map((story, i) => {
        const shift = i % 2 === 0 ? "translate-x-[4%] rotate-[1.5deg]" : "-translate-x-[4%] -rotate-[1.5deg]";
        return (
          <Link
            key={story._id}
            href={`/stories/${story.slug}`}
            className={`story group relative -mt-10 flex w-full min-h-52 flex-col items-center justify-center rounded-t-[12rem] rounded-b-[45%] px-10 pt-12 pb-16 text-center shadow-[0_18px_40px_-24px_rgba(36,27,20,0.45)] ring-1 ring-black/5 transition-transform duration-500 ease-out hover:-translate-y-1 ${shift}`}
            style={{ ...storyThemeStyle(story.theme), zIndex: count - i + 1 }}
          >
            <p className="text-small uppercase tracking-[0.02em] s-muted">{storyWhen(story)}</p>
            <h3 className="s-display mt-2 text-display leading-[0.9] text-balance">{story.title}</h3>
            {story.punctum && (
              <p className="mt-4 max-w-xs text-small leading-snug s-muted group-hover:text-[var(--s-fg)]">
                {story.punctum}
              </p>
            )}
          </Link>
        );
      })}

      {/* The cup. */}
      <div
        className="relative -mt-12 flex h-40 w-[92%] items-end justify-center bg-content pb-8 [clip-path:polygon(0_0,100%_0,86%_100%,14%_100%)]"
        style={{ zIndex: 0 }}
        aria-hidden="true"
      >
        <span className="text-small uppercase tracking-[0.02em] text-surface/70">Adelina</span>
      </div>
    </div>
  );
}
