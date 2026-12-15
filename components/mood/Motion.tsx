"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Scroll motion for the mood board. Every piece reads one number, its
 * progress through the screen: -1 as it enters at the bottom, 0 when it sits
 * in the middle, 1 as it leaves at the top. Each effect turns that number
 * into a different movement, so fruit falls and spins, photos open softly,
 * and layers slide at their own speed.
 *
 * One shared listener drives every piece, and styles are written straight
 * to the element, so scrolling never re-renders React. With reduced motion
 * turned on, everything sits still in its final place.
 */

type Update = (p: number, rect: DOMRect, vh: number) => void;

const pieces = new Map<HTMLElement, Update>();
let queued = false;
let listening = false;

function measure() {
  queued = false;
  const vh = window.innerHeight;
  for (const [el, update] of pieces) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) continue; // far off screen: skip
    const p = (vh / 2 - (r.top + r.height / 2)) / ((vh + r.height) / 2);
    update(Math.max(-1.2, Math.min(1.2, p)), r, vh);
  }
}

function queue() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(measure);
}

export function track(el: HTMLElement, update: Update) {
  pieces.set(el, update);
  if (!listening) {
    listening = true;
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
  }
  queue();
  return () => {
    pieces.delete(el);
  };
}

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
/** Eases out, so movement settles gently instead of stopping hard. */
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * A teeny parallax: the element slides `px` pixels against the scroll as it
 * crosses the screen (up to `px` either way), so things at different depths
 * drift apart a little. Nothing with reduced motion. Returns the cleanup.
 */
export function nudge(el: HTMLElement, px: number) {
  if (reduced() || !px) return () => {};
  el.style.willChange = "transform";
  return track(el, (p) => {
    el.style.transform = `translate3d(0, ${(-p * px).toFixed(1)}px, 0)`;
  });
}

/**
 * fall     — drops in from above and keeps sinking while it spins. For fruit and objects.
 * parallax — slides faster (speed > 0) or slower (speed < 0) than the page. For photos.
 * reveal   — opens like a curtain from the bottom while the image settles. For big photos.
 * drift    — floats sideways with a slight tilt. For small things in the margins.
 */
export type MotionEffect = "fall" | "parallax" | "reveal" | "drift";

interface MotionProps {
  effect: MotionEffect;
  /** How far it travels. 1 is the default; 2 travels twice as far. Negative reverses parallax and drift. */
  speed?: number;
  /** Degrees it turns over the whole scroll (fall and drift). */
  spin?: number;
  /** Resting rotation in degrees. */
  rotate?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Motion({ effect, speed = 1, spin = 0, rotate = 0, className = "", style, children }: MotionProps) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = outer.current;
    const el = inner.current;
    if (!box || !el) return;

    if (reduced()) {
      el.style.transform = `rotate(${rotate}deg)`;
      return;
    }

    return track(box, (p) => {
      const vh = window.innerHeight;
      if (effect === "fall") {
        const y = p * 0.45 * speed * vh;
        el.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotate + p * (spin || 120)}deg)`;
      } else if (effect === "parallax") {
        const y = -p * 0.18 * speed * vh;
        el.style.transform = `translate3d(0, ${y}px, 0) rotate(${rotate}deg)`;
      } else if (effect === "drift") {
        const x = p * 6 * speed;
        el.style.transform = `translate3d(${x}vw, ${-p * 0.1 * vh}px, 0) rotate(${rotate + p * (spin || 14)}deg)`;
      } else {
        const t = ease(clamp01((p + 1) / 0.85));
        el.style.clipPath = `inset(${(1 - t) * 100}% 0 0 0)`;
        el.style.opacity = String(0.35 + 0.65 * t);
        const img = el.firstElementChild as HTMLElement | null;
        if (img) img.style.transform = `scale(${1.18 - 0.18 * t})`;
      }
    });
  }, [effect, speed, spin, rotate]);

  return (
    <div ref={outer} className={className} style={style}>
      <div ref={inner} className={`will-change-transform ${effect === "reveal" ? "overflow-hidden" : ""}`}>
        {children}
      </div>
    </div>
  );
}

interface MergeProps {
  /** The photo underneath. */
  base: ReactNode;
  /** The piece that slides onto it (a scoop, a cutout of the gelato). */
  overlay: ReactNode;
  /** Where the overlay sits once merged, as percentages of the base. */
  at?: { left: number; top: number; width: number };
  /** Where the overlay starts, as an offset in percent of its own size, plus a starting tilt. */
  from?: { x: number; y: number; rotate: number };
  className?: string;
  style?: CSSProperties;
}

/**
 * A photo and a piece of gelato that start apart and come together as the
 * pair reaches the middle of the screen.
 */
export function Merge({
  base,
  overlay,
  at = { left: 52, top: 48, width: 58 },
  from = { x: 70, y: 90, rotate: -18 },
  className = "",
  style,
}: MergeProps) {
  const outer = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = outer.current;
    const a = bottom.current;
    const b = top.current;
    if (!box || !a || !b || reduced()) return;

    return track(box, (p) => {
      const t = ease(clamp01((p + 1) / 1.05));
      const k = 1 - t;
      b.style.transform = `translate3d(${from.x * k}%, ${from.y * k}%, 0) rotate(${from.rotate * k}deg)`;
      a.style.transform = `translate3d(0, ${-k * 6}%, 0) rotate(${-from.rotate * 0.15 * k}deg)`;
    });
  }, [from.x, from.y, from.rotate]);

  return (
    <div ref={outer} className={`${/\babsolute\b/.test(className) ? "" : "relative"} ${className}`} style={style}>
      <div ref={bottom} className="will-change-transform">
        {base}
      </div>
      <div
        ref={top}
        className="absolute will-change-transform"
        style={{ left: `${at.left}%`, top: `${at.top}%`, width: `${at.width}%` }}
      >
        {overlay}
      </div>
    </div>
  );
}
