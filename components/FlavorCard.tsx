import Link from "next/link";
import { MediaFrame } from "./MediaFrame";
import { toneForFlavor } from "@/lib/flavor-tone";
import type { Flavor } from "@/lib/types";

interface FlavorCardProps {
  flavor: Flavor;
  /** How many stories this flavor has been part of. Shown when greater than zero. */
  storyCount?: number;
}

export function FlavorCard({ flavor, storyCount = 0 }: FlavorCardProps) {
  return (
    <Link
      href={`/flavors/${flavor.slug}`}
      className="group block"
    >
      <MediaFrame
        src={flavor.heroImageUrl}
        alt={flavor.name}
        tone={toneForFlavor(flavor.slug)}
        label={flavor.name}
        className="aspect-[4/5] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
      />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-small tracking-[0.02em] text-content">
            {flavor.name}
          </p>
          <p className="mt-1 text-small uppercase text-content-dim">{flavor.finishingTouch}</p>
          {storyCount > 0 && (
            <p className="mt-2 text-small uppercase tracking-[0.02em] text-cherry">
              In {storyCount} {storyCount === 1 ? "story" : "stories"}
            </p>
          )}
        </div>
        <span className="mt-0.5 shrink-0 text-small uppercase tracking-[0.02em] text-content-dim/70">
          {flavor.category === "classic" ? "Classic" : "Experimental"}
        </span>
      </div>
    </Link>
  );
}
