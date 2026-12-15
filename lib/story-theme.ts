import type { CSSProperties } from "react";
import type { Story, StoryDisplayFont, StoryTheme } from "./types";

const DISPLAY_FONTS: Record<StoryDisplayFont, string> = {
  // Both options are KH Teka now; the keys stay so saved stories keep working.
  "mint-display": "var(--font-teka), sans-serif",
  mint: "var(--font-teka), sans-serif",
};

/** CSS variables consumed by the `.story` styles in globals.css. */
export function storyThemeStyle(theme: StoryTheme): CSSProperties {
  return {
    // Every page sits on the same cream. A story's own color lives on in its
    // accent: the gelato, the fruit. (theme.background stays saved, unused.)
    "--s-bg": "var(--color-surface)",
    "--s-fg": "var(--color-tinta)",
    "--s-accent": theme.accent,
    "--s-display": DISPLAY_FONTS[theme.display] ?? DISPLAY_FONTS.mint,
  } as CSSProperties;
}

/** "November 26, 2026". Dates are stored as plain YYYY-MM-DD, so format in UTC to avoid slipping a day. */
export function formatStoryDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The story's own "when" label if it has one, else its full date. */
export function storyWhen(story: Pick<Story, "date" | "dateLabel">): string {
  return story.dateLabel || formatStoryDate(story.date);
}

/** The header's text tone over a story. Every page is cream now, so it is always dark. */
export function headerTone(): "light" | "dark" {
  return "dark";
}

/** The words that say which fruit belongs to a story: its flavors, what's inside, and the flavor notes. */
export function storyFruitText(story: Pick<Story, "flavors" | "inside">): string {
  return [
    ...story.flavors.flatMap((l) => [l.flavor.name, l.flavor.slug, l.note ?? ""]),
    ...story.inside.map((i) => i.name),
  ].join(" · ");
}
