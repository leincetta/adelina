import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { BookingForm } from "@/components/BookingForm";
import { Reveal } from "@/components/Reveal";
import { siteConfig } from "@/lib/site-config";
import { getAllFlavors } from "@/lib/sanity/queries";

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
  const [flavors, { flavor }] = await Promise.all([getAllFlavors(), searchParams]);
  const initialFlavors =
    flavor === undefined ? [] : Array.isArray(flavor) ? flavor : [flavor];

  return (
    <div className="overflow-x-clip pb-16">
      <header className="px-6 pt-36 pb-[8vw] text-center sm:px-10 md:pt-44">
        <h1 className="mx-auto max-w-[13ch] text-balance text-display leading-[0.86]">
          Every story needs an excuse.
        </h1>
        <p className="mx-auto mt-6 max-w-[34ch] text-body">
          A birthday. A dinner at home. A night at your café. Every story on
          this site started with someone who had an occasion. Tell me yours.
        </p>
      </header>

      <div className="relative z-40 px-5 sm:px-8">
        <div className="relative mx-auto max-w-3xl">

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
