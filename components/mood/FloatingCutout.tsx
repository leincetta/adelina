"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { nudge } from "@/components/mood/Motion";

/**
 * A bright circle with its cut-out on it. With `float`, the two drift apart a
 * little as you scroll, the circle one way and the thing on it the other, so
 * the cut-out seems to hover just off its circle. A few pixels, no more.
 */
export function FloatingCutout({
  src,
  color,
  imgStyle,
  float = false,
}: {
  src: string;
  color: string;
  imgStyle: CSSProperties;
  float?: boolean;
}) {
  const circle = useRef<HTMLDivElement>(null);
  const thing = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!float) return;
    const stops = [circle.current && nudge(circle.current, 6), thing.current && nudge(thing.current, -12)];
    return () => stops.forEach((stop) => stop && stop());
  }, [float]);
  return (
    <div className="relative aspect-square">
      <div ref={circle} className="absolute inset-0 rounded-full" style={{ background: color }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a transparent cut-out over its circle */}
      <img ref={thing} src={src} alt="" loading="lazy" className="absolute object-contain" style={imgStyle} />
    </div>
  );
}
