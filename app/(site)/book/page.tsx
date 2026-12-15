import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { BookingForm } from "@/components/BookingForm";
import { Reveal } from "@/components/Reveal";
import { Motion } from "@/components/mood/Motion";
import { Rain } from "@/components/mood/Rain";
import {
  cutoutsOf,
  cutoutWidth,
  Deck,
  fruitOf,
  photosOf,
} from "@/lib/figma-photos";
import { siteConfig } from "@/lib/site-config";
import { getAllFlavors, getAllStories } from "@/lib/sanity/queries";

export const metadata: Metadata = pageMetadata({
  title: "Gelato for your event",
  description:
    "Every Adelina story started with someone who had an occasion. Tell me yours, and let’s make the next one together.",
  path: "/book",
  imageAlt: "Book Adelina gelato for your event",
});

const STEPS = [
  {
    title: "You tell me the occasion.",
    body: "Who’s coming, where, and what you’re celebrating.",
  },
  {
    title: "We pick the flavors.",
    body: "From the list, or a new one made just for that day.",
  },
  {
    title: "I bring the gelato.",
    body: "And if you’re up for it, the day becomes a story here.",
  },
];

interface BookPageProps {
  searchParams: Promise<{ flavor?: string | string[] }>;
}

export default async function BookPage({ searchParams }: BookPageProps) {
  const [flavors, stories, { flavor }] = await Promise.all([
    getAllFlavors(),
    getAllStories(),
    searchParams,
  ]);
  const initialFlavors =
    flavor === undefined ? [] : Array.isArray(flavor) ? flavor : [flavor];

  // The stories so far, raining around the opening line: every one started with someone's occasion.
  const photos = stories.flatMap((s) => photosOf(s.slug));
  // Two different single fruits for the margins beside the form.
  const pool = cutoutsOf("vibe").filter(
    (c) => !c.tags.includes("many") && !c.tags.includes("still"),
  );
  const margin = pool
    .filter((c, i) => pool.findIndex((o) => fruitOf(o) === fruitOf(c)) === i)
    .slice(2, 4);

  return (
    <div className="overflow-x-clip pb-16">
      <Rain
        seed={41}
        rows={2}
        photos={photos}
        deck={new Deck(pool.filter((c) => !margin.includes(c)))}
        drawn={false}
        labels={stories.slice(0, 6).map((s) => s.title)}
      >
        <p className="text-small uppercase tracking-[0.02em] text-content-dim">
          Gelato for your event
        </p>
        <h1 className="mx-auto mt-4 max-w-[13ch] text-balance text-display leading-[0.86]">
          Every story needs an excuse.
        </h1>
        <p className="mx-auto mt-6 max-w-[34ch] text-body">
          A birthday. A dinner at home. A night at your café. Every story on
          this site started with someone who had an occasion. Tell me yours.
        </p>
      </Rain>

      <div className="relative z-40 px-5 sm:px-8">
        <div className="relative mx-auto max-w-3xl">
          {/* Fruit drifting in the margins, pinned outside the column so it never crosses the words or the form. */}
          {margin.map((c, i) => (
            <Motion
              key={c.src}
              effect="drift"
              speed={i ? -0.7 : 0.5}
              rotate={i ? 16 : -12}
              className={`pointer-events-none absolute hidden xl:block ${i ? "left-[calc(100%+3rem)] top-[45%]" : "right-[calc(100%+3rem)] top-[18%]"}`}
              style={{ width: cutoutWidth(c) ?? "7rem" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out */}
              <img src={c.src} alt="" aria-hidden className="w-full" />
            </Motion>
          ))}

          <Reveal>
            {/* Not a row of boxes: each step a little further down and across, like notes on a table. */}
            <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  className={
                    [
                      "",
                      "sm:mt-10 sm:translate-x-3",
                      "sm:mt-20 sm:translate-x-6",
                    ][i]
                  }
                >
                  <p className="text-small uppercase tracking-[0.02em] text-content-dim">
                    0{i + 1}
                  </p>
                  <p className="mt-2 text-body leading-snug">{step.title}</p>
                  <p className="mt-1 text-small text-content-dim">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-10 max-w-xl text-content-dim">
              Curious what I’ve made before? See{" "}
              <Link
                href="/flavors"
                className="underline underline-offset-4 hover:text-content"
              >
                everything I make
              </Link>
              . Rather write? Email me at{" "}
              <a
                href={`mailto:${siteConfig.email}`}
                className="underline underline-offset-4 hover:text-content"
              >
                {siteConfig.email}
              </a>
              .
            </p>
          </Reveal>

          <Reveal delay={150} className="mt-16">
            <BookingForm flavors={flavors} initialFlavors={initialFlavors} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
