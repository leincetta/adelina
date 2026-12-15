import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { storyWhen } from "@/lib/story-theme";
import type { Flavor, Story } from "@/lib/types";

/**
 * Every flavor, A to Z, with the stories it appeared in (or "From my
 * kitchen" for experiments that never went to a party). Lives on the About
 * page, under "What I make".
 */
export function FlavorList({ flavors, stories }: { flavors: Flavor[]; stories: Story[] }) {
  // Every story each flavor showed up in, oldest first, so the first one is where it began.
  const storiesBySlug = new Map<string, Story[]>();
  for (const story of [...stories].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const { flavor } of story.flavors) {
      storiesBySlug.set(flavor.slug, [...(storiesBySlug.get(flavor.slug) ?? []), story]);
    }
  }

  const sorted = [...flavors].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  const groups = new Map<string, typeof sorted>();
  for (const flavor of sorted) {
    const letter = flavor.name.normalize("NFD")[0]?.toUpperCase() ?? "#";
    groups.set(letter, [...(groups.get(letter) ?? []), flavor]);
  }

  return (
    <>
        <Reveal delay={150}>
        <nav aria-label="Jump to letter" className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-small text-content-dim">
          {[...groups.keys()].map((letter) => (
            <a key={letter} href={`#letter-${letter}`} className="hover:text-content">
              {letter}
            </a>
          ))}
        </nav>
      </Reveal>

      <div className="mt-10">
        {[...groups.entries()].map(([letter, items]) => (
          <section key={letter} id={`letter-${letter}`} className="scroll-mt-32 border-t border-content/10 pt-6 pb-10">
            <h2 className="text-small uppercase tracking-[0.02em] text-content-dim">{letter}</h2>
            <ul className="mt-4 space-y-7">
              {items.map((flavor) => {
                const appearances = storiesBySlug.get(flavor.slug) ?? [];
                const first = appearances[0];
                return (
                  <li key={flavor._id} className="grid gap-1 sm:grid-cols-[1fr_auto] sm:gap-6">
                    <div>
                      <Link href={`/flavors/${flavor.slug}`} className="text-body leading-tight hover:underline underline-offset-4">
                        {flavor.name}
                      </Link>
                      {flavor.shortDescription && (
                        <p className="mt-1 max-w-lg text-content-dim">{flavor.shortDescription}</p>
                      )}
                      {appearances.length > 0 && (
                        <p className="mt-2 text-small text-content-dim">
                          In{" "}
                          {appearances.map((story, i) => (
                            <span key={story._id}>
                              {i > 0 && (i === appearances.length - 1 ? " and " : ", ")}
                              <Link href={`/stories/${story.slug}`} className="underline underline-offset-4 hover:text-content">
                                {story.title}
                              </Link>
                            </span>
                          ))}
                        </p>
                      )}
                    </div>
                    <p className="text-small text-content-dim sm:text-right sm:pt-2">
                      {first ? storyWhen(first) : "From my kitchen"}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
