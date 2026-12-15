import Link from "next/link";
import { storyThemeStyle, storyWhen } from "@/lib/story-theme";
import type { Story } from "@/lib/types";

interface StoryCardProps {
  story: Story;
  /** "feature" is the big, full-width card used for the newest story on the home page. */
  size?: "default" | "feature";
}

/** A story's cover, painted in that story's own colors and headline type. */
export function StoryCard({ story, size = "default" }: StoryCardProps) {
  const feature = size === "feature";

  return (
    <Link
      href={`/stories/${story.slug}`}
      className={`story group flex flex-col justify-between transition-transform duration-500 ease-out hover:-translate-y-1 ${
        feature ? "min-h-[32rem] p-8 sm:p-14" : "min-h-[28rem] p-8 sm:p-10"
      }`}
      style={storyThemeStyle(story.theme)}
    >
      <p className="text-small uppercase tracking-[0.02em] s-muted">
        {storyWhen(story)}
        {story.place && ` / ${story.place}`}
      </p>
      <div>
        <h3
          className="s-display text-display leading-[0.9] text-balance max-w-[18ch]"
        >
          {story.title}
        </h3>
        <p className={`mt-6 s-muted ${feature ? "max-w-2xl text-body" : "max-w-md"}`}>{story.dek}</p>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4">
          {story.flavors.length > 0 && (
            <p className="text-small uppercase tracking-[0.02em]">
              {story.flavors.map((l) => l.flavor.name).join(" · ")}
            </p>
          )}
          <span className="text-small uppercase tracking-[0.02em] s-muted group-hover:underline underline-offset-4">
            Read the story &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
