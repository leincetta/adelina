import type { Metadata } from "next";
import { SignupForm } from "@/components/SignupForm";
import { Reveal } from "@/components/Reveal";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Join the Pint Club",
  description:
    "Free to join. Hear about every pint drop a day before the shop, and taste new flavors before anyone else.",
};

const BENEFITS = [
  {
    title: "You hear first.",
    body: "Every pint drop lands in your inbox a day before it opens in the shop.",
  },
  {
    title: "You taste what’s next.",
    body: "New flavors from my kitchen, before anyone else. You help pick the next drop.",
  },
];

export default function JoinPage() {
  return (
    <div className="min-h-[100svh] flex items-center pt-24 pb-16 px-5 sm:px-8">
      <div className="mx-auto max-w-md w-full text-center">
        <Reveal>
          <p className="text-small uppercase tracking-[0.02em] text-content-dim">
            Adelina Pint Club
          </p>
          <h1 className="mt-3 text-display leading-none text-balance">
            Free to join. First to know.
          </h1>
          <p className="mt-5 text-content-dim">
            Pints come out in small batches, and they go fast. The club is how
            you don’t miss them.
          </p>

          <ol className="mt-10 space-y-6 text-left">
            {BENEFITS.map((benefit, i) => (
              <li key={benefit.title} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="text-small uppercase tracking-[0.02em] text-content-dim pt-1.5">0{i + 1}</span>
                <span>
                  <span className="block text-body leading-snug">{benefit.title}</span>
                  <span className="mt-1 block text-small text-content-dim">{benefit.body}</span>
                </span>
              </li>
            ))}
          </ol>

          <SignupForm className="mt-10 text-left" />
          <p className="mt-3 text-small uppercase text-content-dim">No spam, just drops. Leave anytime.</p>
        </Reveal>

        <Reveal delay={150} className="mt-16 flex items-center justify-center gap-6">
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            className="text-small tracking-[0.02em] text-content-dim/70 hover:text-content-dim transition-colors"
          >
            Follow {siteConfig.instagramHandle}
          </a>
          <span className="text-content-dim/30">·</span>
          <a
            href="/book"
            className="text-small tracking-[0.02em] text-content-dim/70 hover:text-content-dim transition-colors"
          >
            Plan your gelato
          </a>
        </Reveal>
      </div>
    </div>
  );
}
