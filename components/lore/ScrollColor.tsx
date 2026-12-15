"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface Palette {
  bg: string;
  fg: string;
  tone: "light" | "dark";
}

/**
 * One background for the whole page that changes color as you scroll.
 * Each child section marks its colors with data-scroll-bg / data-scroll-fg /
 * data-scroll-tone; when a section reaches the middle of the screen, the
 * page eases to its background, all text follows its text color
 * (--scroll-fg), and the site header switches tone with it.
 */
export function ScrollColor({ initial, children }: { initial: Palette; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [palette, setPalette] = useState(initial);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          setPalette({
            bg: el.dataset.scrollBg ?? initial.bg,
            fg: el.dataset.scrollFg ?? initial.fg,
            tone: el.dataset.scrollTone === "light" ? "light" : "dark",
          });
        }
      },
      // A thin line across the middle of the screen: whichever section crosses it sets the colors.
      { rootMargin: "-50% 0px -50% 0px" }
    );
    root.querySelectorAll("[data-scroll-bg]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [initial.bg, initial.fg]);

  return (
    <div
      ref={ref}
      data-header-tone={palette.tone}
      className="transition-[background-color] duration-700 ease-out motion-reduce:transition-none"
      style={{ backgroundColor: palette.bg, "--scroll-fg": palette.fg } as CSSProperties}
    >
      {children}
    </div>
  );
}
