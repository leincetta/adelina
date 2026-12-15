import Image from "next/image";

interface MediaFrameProps {
  src?: string | null;
  videoSrc?: string | null;
  alt: string;
  /** The gelato's color: until there's a photo, a circle of it stands in. */
  color?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  fill?: boolean;
}

/**
 * Renders a video (muted, looping) when one exists, else an image via
 * next/image, else a circle the color of the gelato on the cream, so a flavor
 * without photos yet still looks intended rather than empty.
 */
export function MediaFrame({
  src,
  videoSrc,
  alt,
  color = "#e8dcc2",
  priority = false,
  sizes = "100vw",
  className = "",
  fill = true,
}: MediaFrameProps) {
  // Callers that need to fill an ancestor (e.g. a full-bleed hero) pass their
  // own `absolute inset-0`. Tailwind's cascade order makes a hardcoded
  // `relative` win over that regardless of class order in the string, which
  // silently collapses the wrapper to 0 height. Only default to `relative`
  // when the caller hasn't already set a position utility.
  const isPositioned = /\b(absolute|fixed|sticky)\b/.test(className);
  const positionClass = isPositioned ? "" : "relative";

  if (videoSrc) {
    return (
      <div className={`${positionClass} overflow-hidden ${className}`}>
        <video
          src={videoSrc}
          poster={src ?? undefined}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="grain-overlay" />
      </div>
    );
  }

  if (src) {
    return (
      <div className={`${positionClass} overflow-hidden ${className}`}>
        <Image
          src={src}
          alt={alt}
          fill={fill}
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
        <div className="grain-overlay" />
      </div>
    );
  }

  return (
    <div className={`${positionClass} overflow-hidden ${className}`}>
      {/* A circle as big as the frame allows, centered, whatever the frame's shape. */}
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-[10%] h-[80%] w-[80%]">
        <circle cx="50" cy="50" r="50" fill={color} />
      </svg>
    </div>
  );
}
