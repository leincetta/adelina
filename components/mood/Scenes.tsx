import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { LoreShape } from "@/components/lore/LoreObject";
import { Merge, Motion } from "@/components/mood/Motion";
import { Ph } from "@/components/mood/MoodBoard";
import { Logo } from "@/components/Logo";
import { ratioOf, type Asset } from "@/lib/figma-photos";
import { Scene } from "@/components/mood/Scene";

/**
 * Pinned scenes for the scroll journey. Each one holds the screen while
 * scrolling plays it, driven by --p (0 → 1) from <Scene>:
 *
 * ZoomScene       a small photo grows until it fills the screen, then a line appears over it
 * WordsScene      a sentence lights up word by word
 * GalleryScene    a row of photos slides sideways while you scroll down
 * StackScene      cards slide up and pile on top of each other
 * SplitScene      text stays fixed on one side while photos scroll past on the other (not pinned as a whole)
 * NameScene       the page cuts to red and the Adelina wordmark grows to fill it, then a line comes in under it
 */

const css = (v: Record<string, string | number>) => v as CSSProperties;

/** The zoom finishes at 60% of the scene, then holds while the line fades in. */
const ZOOM = "min(1, var(--p) * 1.65)";

export function ZoomScene({
  label,
  src,
  kicker,
  title,
  body,
  cta,
  href,
}: {
  label: string;
  src?: string;
  /** Shown above the small photo before it grows. */
  kicker?: string;
  /** Appears over the photo once it fills the screen. */
  title: string;
  body?: string;
  cta?: string;
  href?: string;
}) {
  return (
    <Scene length={2.6} innerClassName="grid place-items-center">
      {kicker && (
        <p
          className="absolute top-[14svh] text-small uppercase tracking-[0.02em] text-content-dim"
          style={{ opacity: "calc(1 - var(--p) * 4)" }}
        >
          {kicker}
        </p>
      )}
      <div
        className="absolute inset-0 overflow-hidden will-change-transform"
        style={{
          transform: `scale(calc(0.38 + 0.62 * ${ZOOM}))`,
          borderRadius: `calc((1 - ${ZOOM}) * 2rem)`,
        }}
      >
        <div className="h-full w-full [&>div]:h-full [&>div]:!aspect-auto">
          <Ph ratio="16/9" label={label} src={src} />
        </div>
        <div className="absolute inset-0 bg-tinta" style={{ opacity: `calc(${ZOOM} * 0.62)` }} />
      </div>
      <div
        className="relative z-10 px-5 text-center text-crema sm:px-8"
        style={{
          opacity: "clamp(0, calc(var(--p) * 4 - 2.3), 1)",
          transform: "translateY(calc((1 - clamp(0, calc(var(--p) * 4 - 2.3), 1)) * 3rem))",
        }}
      >
        <h2 className="mx-auto max-w-[14ch] text-balance text-display leading-[0.86]">{title}</h2>
        {body && <p className="mx-auto mt-6 max-w-[32ch] text-body">{body}</p>}
        {cta && href && (
          <Link
            href={href}
            className="mt-8 inline-block bg-crema px-8 py-4 text-small uppercase tracking-[0.02em] text-tinta transition-colors hover:opacity-80 hover:text-crema"
          >
            {cta}
          </Link>
        )}
      </div>
    </Scene>
  );
}

export function WordsScene({ text, kicker }: { text: string; kicker?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  const n = words.length;
  return (
    <Scene length={2} innerClassName="flex flex-col items-center justify-center px-5 text-center sm:px-8">
      {kicker && <p className="mb-6 text-small uppercase tracking-[0.02em] text-content-dim">{kicker}</p>}
      <h2 className="max-w-[16ch] text-balance text-display leading-[0.9]">
        {words.map((word, i) => (
          <span
            key={i}
            className="inline-block transition-none"
            style={{ opacity: `clamp(0.12, calc(var(--p) * ${n * 1.35} - ${i}), 1)` }}
          >
            {word}
            {i < n - 1 ? " " : ""}
          </span>
        ))}
      </h2>
    </Scene>
  );
}

export interface GalleryItem {
  label: string;
  ratio?: string;
  src?: string;
  caption?: string;
  href?: string;
}

export function GalleryScene({ title, kicker, items }: { title: string; kicker?: string; items: GalleryItem[] }) {
  return (
    <Scene length={Math.max(2.5, items.length * 0.55 + 1)} innerClassName="flex flex-col justify-center">
      <div className="px-5 sm:px-8">
        {kicker && <p className="text-small uppercase tracking-[0.02em] text-content-dim">{kicker}</p>}
        <h2 className="mt-3 max-w-[16ch] text-balance text-display leading-[0.86]">{title}</h2>
      </div>
      <div
        className="mt-10 flex w-max items-start gap-5 pl-5 pr-[10vw] will-change-transform sm:gap-8 sm:pl-[35vw]"
        style={{ transform: "translateX(calc(var(--p) * (-100% + 100vw)))" }}
      >
        {items.map((item, i) => {
          const ratio = item.ratio ?? ["4/5", "1/1", "3/4", "4/3"][i % 4];
          const card = (
            <figure className="shrink-0" style={{ height: "46svh", aspectRatio: ratio, marginTop: i % 2 ? "6svh" : 0 }}>
              <Ph ratio={ratio} label={item.label} src={item.src} tone={i} />
              {item.caption && (
                <figcaption className="mt-3 max-w-full text-small uppercase tracking-[0.02em]">{item.caption}</figcaption>
              )}
            </figure>
          );
          return item.href ? (
            <Link key={i} href={item.href} className="block shrink-0 transition-opacity hover:opacity-80">
              {card}
            </Link>
          ) : (
            <div key={i} className="shrink-0">
              {card}
            </div>
          );
        })}
      </div>
    </Scene>
  );
}

export interface StackCard {
  kicker?: string;
  title: string;
  body?: string;
  href?: string;
  cta?: string;
  label: string;
  src?: string;
  accent?: string;
}

export function StackScene({ cards }: { cards: StackCard[] }) {
  const n = cards.length;
  const k = Math.max(1, n - 1) * 1.15;
  return (
    <Scene length={n * 0.9 + 0.6} innerClassName="px-5 sm:px-8">
      {cards.map((card, i) => {
        const arrive = i === 0 ? "0" : `clamp(0, calc(${i} - var(--p) * ${k}), 1)`;
        const covered = `clamp(0, calc(var(--p) * ${k} - ${i}), 1)`;
        return (
          <div
            key={i}
            className="absolute inset-x-5 top-[12svh] bottom-[6svh] will-change-transform sm:inset-x-8"
            style={css({
              transform: `translateY(calc(${arrive} * 110svh)) scale(calc(1 - ${covered} * 0.06)) rotate(${i % 2 ? 1 : -1}deg)`,
              "--s-accent": card.accent ?? "var(--color-frutilla)",
            })}
          >
            <div className="grid h-full grid-rows-[auto_1fr] gap-6 bg-surface-soft p-6 md:grid-cols-2 md:grid-rows-1 md:p-10">
              <div className="flex flex-col justify-end">
                {card.kicker && <p className="text-small uppercase tracking-[0.02em] text-content-dim">{card.kicker}</p>}
                <h3 className="mt-3 text-balance text-display leading-[0.86]">{card.title}</h3>
                {card.body && <p className="mt-4 max-w-[34ch] text-body">{card.body}</p>}
                {card.href && card.cta && (
                  <Link href={card.href} className="mt-6 text-small uppercase tracking-[0.02em] underline underline-offset-4 hover:opacity-60">
                    {card.cta} &rarr;
                  </Link>
                )}
              </div>
              <div className="relative min-h-0 overflow-hidden">
                <div className="absolute inset-0 [&>div]:h-full [&>div]:!aspect-auto">
                  <Ph ratio="1/1" label={card.label} src={card.src} tone={i} />
                </div>
                <div className="absolute bottom-[8%] left-1/2 w-[46%] -translate-x-1/2">
                  <LoreShape item={{ kind: "scoop", depth: "front", x: 0, y: 0, w: 100 }} />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </Scene>
  );
}

export function SplitScene({
  kicker,
  title,
  body,
  labels,
  flip = false,
  children,
  assets,
}: {
  kicker?: string;
  title: string;
  body?: string | string[];
  labels: string[];
  flip?: boolean;
  /** Extra content under the text, on the fixed side. */
  children?: ReactNode;
  /** Photos for the labels, in the same order; their own shape sets the frame. */
  assets?: (Asset | undefined)[];
}) {
  const paragraphs = Array.isArray(body) ? body : body ? [body] : [];
  return (
    <section className="relative grid gap-10 px-5 sm:px-8 md:grid-cols-2 md:gap-16">
      <div className={`md:sticky md:top-0 md:flex md:h-svh md:flex-col md:justify-center ${flip ? "md:order-2" : ""}`}>
        {kicker && <p className="text-small uppercase tracking-[0.02em] text-content-dim">{kicker}</p>}
        <h2 className="mt-3 max-w-[14ch] text-balance text-display leading-[0.86]">{title}</h2>
        {paragraphs.map((p, i) => (
          <p key={i} className="mt-6 max-w-[38ch] text-body">
            {p}
          </p>
        ))}
        {children}
      </div>
      <div className="flex flex-col gap-[10svh] md:py-[20svh]">
        {labels.map((label, i) => {
          const asset = assets?.[i];
          const photo = <Ph ratio={asset ? ratioOf(asset) : ["4/5", "1/1", "3/4"][i % 3]} label={label} src={asset?.src} tone={i} />;
          return i === 1 ? (
            <Merge
              key={i}
              className={i % 2 ? "md:ml-[18%]" : "md:mr-[12%]"}
              base={photo}
              overlay={<LoreShape item={{ kind: "scoop", depth: "front", x: 0, y: 0, w: 100 }} />}
            />
          ) : (
            <Motion
              key={i}
              effect={i % 2 ? "parallax" : "reveal"}
              speed={0.8}
              rotate={i % 3 === 2 ? 2 : 0}
              className={i % 2 ? "md:ml-[18%]" : "md:mr-[12%]"}
            >
              {photo}
            </Motion>
          );
        })}
      </div>
    </section>
  );
}

/** The wordmark finishes growing at 55% of the scene, then holds while the line comes in. */
const GROW = "min(1, var(--p) * 1.8)";
const LINE_IN = "clamp(0, calc(var(--p) * 4 - 2.2), 1)";

/**
 * A hard cut: the page turns red, the Adelina wordmark grows from small to
 * the width of the screen, then a line comes in under it. The wordmark and the
 * line never overlap. The header turns cream over it.
 */
export function NameScene({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div data-header-tone="light" className="bg-cherry text-crema">
      <Scene length={2.8} innerClassName="flex flex-col items-center justify-center px-5 sm:px-8">
        <div
          className="w-[86vw] max-w-[1400px] will-change-transform [&_path]:[fill:var(--color-crema)]"
          style={{
            transform: `translateY(calc(${LINE_IN} * -6svh)) scale(calc(0.3 + 0.7 * ${GROW}))`,
          }}
        >
          <Logo className="h-auto w-full" />
        </div>
        <div className="mt-[6svh] text-center" style={{ opacity: LINE_IN, transform: `translateY(calc((1 - ${LINE_IN}) * 3rem))` }}>
          {kicker && <p className="text-small uppercase tracking-[0.02em] opacity-80">{kicker}</p>}
          <h2 className="mx-auto mt-3 max-w-[18ch] text-balance text-[clamp(2rem,4.6vw,3.8rem)] leading-[0.9]">{title}</h2>
        </div>
      </Scene>
    </div>
  );
}
