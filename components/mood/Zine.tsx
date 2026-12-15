import type { ReactNode } from "react";
import { handText, Marked, Scrawl, type Mark } from "@/components/mood/Marked";
import type { Asset, Note } from "@/lib/figma-photos";
import { myHand } from "@/lib/hand-font";

const INK = "#3a261c";

/** A photo slot. `marks` are stand-in notes drawn over it until it has real handwriting from Figma. */
export type ZinePhoto = { label: string; asset?: Asset; marks?: Mark[] };

/**
 * Like a spread from a small food zine, laid straight on the page: a quiet
 * title, photos of different sizes set off-center with lots of space, and
 * handwritten notes beside them and on them. The notes are Adelina's own handwriting (phone photos dropped
 * in the Figma "Handwriting" section, named "<story> · <slot>"); until there
 * is one, the words are set in MyHand, the same handwriting made into a
 * font. Photos can carry handwriting too (see Marked).
 */
export function Zine({
  title,
  subtitle,
  recipe,
  aside,
  note,
  notes,
  photos,
}: {
  title: string;
  subtitle: string;
  /** Numbered items with a line each: the recipe, in your hand. */
  recipe: { name: string; detail?: string }[];
  /** A short line beside the small photos. */
  aside?: string;
  /** A few lines under the big photo on the right page. */
  note?: string;
  /** Real handwriting by slot ("recipe", "aside", "note"), from Figma. */
  notes: Record<string, Note>;
  /** Five photos: small, portrait, big (left page), small, big (right page). */
  photos: [ZinePhoto, ZinePhoto, ZinePhoto, ZinePhoto, ZinePhoto];
}) {
  const [small, portrait, bigLeft, smallRight, bigRight] = photos;

  return (
    <section className="px-5 sm:px-8">
      <div className="mx-auto grid max-w-[1400px] gap-16 md:grid-cols-2 md:gap-[6%]" style={{ color: INK }}>
        {/* Left */}
        <Column>
          <div className="h-px w-5" style={{ background: INK }} />
          {/* Quiet, like a zine: not the site's big uppercase headline style (globals.css). */}
          <h2
            className="mt-3 text-[clamp(1.05rem,1.7vw,1.6rem)] font-medium leading-[1.15]"
            style={{ textTransform: "none", letterSpacing: "-0.01em", WebkitTextStroke: 0 }}
          >
            {title}
            <br />
            {subtitle}
          </h2>

          <div className="mt-[7%] grid grid-cols-[1.35fr_1fr] gap-[6%]">
            <Hand note={notes.recipe} rotate={-0.6}>
              {recipe.map((r, i) => (
                <span key={r.name} className="block [&:not(:first-child)]:mt-3">
                  {/* The number in a hand-drawn circle, the name underlined. */}
                  <span className="relative mr-2 inline-block px-[0.3em]">
                    {i + 1}
                    <Scrawl shape="circle" color={INK} className="absolute -inset-x-[0.1em] -inset-y-[0.15em] h-[calc(100%+0.3em)] w-[calc(100%+0.2em)]" />
                  </span>
                  <span className="underline decoration-1 underline-offset-4">{handText(r.name)}</span>
                  {r.detail && (
                    <>
                      <br />
                      {handText(r.detail)}
                    </>
                  )}
                </span>
              ))}
            </Hand>
            <div className="flex flex-col items-end gap-[10%]">
              <Photo photo={small} ratio="4/3" tone={0} className="w-full" />
              <Photo photo={portrait} ratio="3/4" tone={1} className="w-[46%] self-start" />
            </div>
          </div>

          {aside && (
            <div className="mt-[6%] ml-[4%] max-w-[46%]">
              <Hand note={notes.aside} rotate={1.2}>
                {handText(aside)}
              </Hand>
            </div>
          )}
          <Photo photo={bigLeft} ratio="4/5" tone={2} className="mt-[5%] ml-[28%] w-[48%]" />
        </Column>

        {/* Right */}
        <Column>
          <Photo photo={smallRight} ratio="4/3" tone={1} className="ml-auto w-[26%]" />
          <Photo photo={bigRight} ratio="4/5" tone={0} className="mt-[5%] ml-[8%] w-[62%]" />
          {note && (
            <div className="mt-[5%] ml-[38%] max-w-[56%]">
              <Hand note={notes.note} rotate={-0.4}>
                {handText(note)}
              </Hand>
            </div>
          )}
        </Column>
      </div>
    </section>
  );
}

/** One column of the spread, straight on the page: no paper, no fold. */
function Column({ children }: { children: ReactNode }) {
  return <div className="relative flex flex-col">{children}</div>;
}

function Photo({ photo, ratio, tone, className = "" }: { photo: ZinePhoto; ratio: string; tone: number; className?: string }) {
  return (
    <div className={className}>
      <Marked ratio={ratio} label={photo.label} src={photo.asset?.src} tone={tone} overlays={photo.asset?.overlays} marks={photo.marks} />
    </div>
  );
}

/** Your handwriting from Figma when there is some for this slot; the stand-in font otherwise. */
function Hand({ note, rotate = 0, children }: { note?: Note; rotate?: number; children: ReactNode }) {
  if (note) {
    // eslint-disable-next-line @next/next/no-img-element -- a transparent scan, sized by its own width
    return <img src={note.src} alt="" width={note.w} height={note.h} className="h-auto w-full" style={{ rotate: `${rotate}deg` }} />;
  }
  return (
    <p
      className={`${myHand.className} uppercase leading-[1.55] tracking-[0.02em] text-[clamp(0.9rem,1.25vw,1.2rem)]`}
      style={{ rotate: `${rotate}deg` }}
    >
      {children}
    </p>
  );
}
