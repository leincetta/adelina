"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { siteConfig } from "@/lib/site-config";
import { luminanceAt } from "@/lib/backdrop-tone";

/** English only for now. */
const LEFT_LINKS = [
  { href: "/stories", en: "Stories" },
  { href: "/flavors", en: "Flavors" },
];
const RIGHT_LINKS = [
  ...(siteConfig.shopOpen ? [{ href: "/shop", en: "Shop" }] : []),
  { href: "/book", en: "Contact" },
];
const ALL_LINKS = [...LEFT_LINKS, ...RIGHT_LINKS];

/**
 * No bar, no background: the logo sits big in the middle and the links sit in
 * the corners, right on top of whatever is underneath. A thin strip in the
 * bottom corners does the same. Each link and label is black, and turns light
 * by itself while what's under it is dark (a photo, the black Villa Adelina
 * part), so it can always be read; the logo stays Adelina red, always at
 * its big size. On the home page it starts huge and black in the middle of
 * the first screen (where GELATO used to be), and shrinks into its place up
 * top as you scroll, turning red as it lands. Past the first screen it steps
 * aside while you scroll down, and comes back when you scroll up.
 */

/** Below this luminance under a label (0 black, 1 white), the label turns light. */
const DARK = 0.45;
export function Header() {
  const [open, setOpen] = useState(false);
  const mark = useRef<HTMLSpanElement>(null);
  const [pintsLeft, setPintsLeft] = useState(0);
  const pathname = usePathname();

  // When pints are for sale, the Shop link carries a badge with how many are left.
  useEffect(() => {
    let alive = true;
    fetch("/api/pint-drops")
      .then((r) => (r.ok ? r.json() : { drops: [] }))
      .then((data: { drops: { quantityAvailable: number }[] }) => {
        if (alive) setPintsLeft(data.drops.reduce((sum, d) => sum + d.quantityAvailable, 0));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  const badge = (href: string, size: "small" | "large" = "small") =>
    href === "/shop" && pintsLeft > 0 ? (
      <span
        className={`inline-flex shrink-0 items-center rounded-full bg-cherry leading-none text-bone ${
          size === "large" ? "mt-3 px-3 py-1.5 text-small" : "px-[0.6em] py-[0.35em] text-[0.85em]"
        }`}
        aria-label={`${pintsLeft} ${pintsLeft === 1 ? "pint" : "pints"} left`}
      >
        {pintsLeft} left
      </span>
    ) : null;

  useEffect(() => {
    let ticking = false;

    // Each label reads three points across itself and turns light over dark.
    const adapt = () => {
      const labels = [...document.querySelectorAll<HTMLElement>("[data-adapt]")].filter((el) => el.offsetParent);
      const points = labels.flatMap((el) => {
        const r = el.getBoundingClientRect();
        const y = r.top + r.height / 2;
        return [r.left + 2, r.left + r.width / 2, r.right - 2].map((x) => [x, y] as [number, number]);
      });
      const lums = luminanceAt(points, "[data-site-chrome]");
      labels.forEach((el, i) => {
        const l = (lums[i * 3] + lums[i * 3 + 1] + lums[i * 3 + 2]) / 3;
        el.dataset.tone = l < DARK ? "light" : "dark";
      });
    };

    // Home only: the logo grows from its spot up top to the width of the screen, centered on the first screen.
    // Everywhere else it stays put, always visible, at a size that sits beside the menu.
    const land = () => {
      const el = mark.current;
      if (!el) return;
      if (pathname !== "/") {
        el.style.transform = "";
        el.dataset.big = "";
        return;
      }
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const top = el.parentElement!.getBoundingClientRect().top + window.scrollY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const big = Math.min((0.7 * vw) / w, (0.45 * vh) / h);
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.6)));
      const ease = 1 - (1 - p) ** 2;
      const scale = big + (1 - big) * ease;
      const dy = (vh / 2 - (top + h / 2)) * (1 - ease);
      el.style.transform = `translateY(${dy}px) scale(${scale})`;
      el.style.opacity = "1";
      el.dataset.big = p < 0.97 ? "1" : "";
    };

    const update = () => {
      land();
      adapt();
      ticking = false;
    };
    // Photos and fruit move on their own too (and load late): look again now and then.
    const every = window.setInterval(update, 400);

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    };

    // First read after the new page has painted.
    const first = window.requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(first);
      window.clearInterval(every);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const close = () => setOpen(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  /** Black, or light while what's under it is dark (set by adapt above); black on the open menu. */
  const ADAPT = "transition-colors duration-200 data-[tone=light]:text-crema";

  const corner = (links: typeof LEFT_LINKS, align: "left" | "right") => (
    <nav className={`hidden md:flex items-center gap-8 lg:gap-12 ${align === "right" ? "justify-end" : ""}`}>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          data-adapt
          className={`group text-small font-medium leading-none ${ADAPT} ${align === "right" ? "text-right" : ""}`}
        >
          <span className="flex items-center gap-2">
            <span className={isActive(link.href) ? "underline underline-offset-4" : "group-hover:underline group-hover:underline-offset-4"}>
              {link.en}
            </span>
            {badge(link.href)}
          </span>
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      <header
        data-site-chrome
        className={`pointer-events-none fixed inset-x-0 top-0 z-50 text-tinta ${open ? "[&_[data-adapt]]:!text-tinta" : ""}`}
      >
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start px-5 pt-5 sm:px-8 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {corner(LEFT_LINKS, "left")}
          <span className="md:hidden" />

          {/* Home from anywhere; on the home page itself, back to the top. */}
          <Link
            href="/"
            onClick={(e) => {
              close();
              if (pathname === "/") {
                e.preventDefault();
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
              }
            }}
            aria-label="Adelina, home"
            className="block justify-self-center"
          >
            {/* Huge and black while it's the home's first screen, red once it's up top. */}
            <span
              ref={mark}
              data-big={pathname === "/" ? "1" : ""}
              // Hidden on the home until it has been placed, so it never flashes small first.
              style={pathname === "/" ? { opacity: 0 } : undefined}
              className="block origin-center will-change-transform data-[big=1]:[--color-cherry:var(--color-tinta)] [&_path]:transition-[fill] [&_path]:duration-300"
            >
              <Logo
                className="block h-10 w-auto sm:h-12 md:h-14"
              />
            </span>
          </Link>

          {corner(RIGHT_LINKS, "right")}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            data-adapt
            className={`relative z-[60] flex h-8 w-8 flex-col items-center justify-center gap-1.5 justify-self-end md:hidden ${ADAPT}`}
          >
            <span className={`block h-px w-6 bg-current transition-transform ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
            <span className={`block h-px w-6 bg-current transition-transform ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            {pintsLeft > 0 && !open && (
              <span aria-hidden className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-cherry" />
            )}
          </button>
        </div>

        {/* Mobile menu */}
        <div
          className={`fixed inset-0 -z-10 bg-crema transition-opacity duration-300 md:hidden ${
            open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <nav className="flex h-full flex-col items-center justify-center gap-7 text-center">
            {ALL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={close} className="leading-tight">
                <span className="block text-display">{link.en}</span>
                {badge(link.href, "large")}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Bottom corners */}
      <div
        data-site-chrome
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[47] hidden text-tinta md:block"
      >
        <div className="grid w-full grid-cols-3 items-end px-8 pb-5 text-small font-medium leading-none [&_a]:pointer-events-auto">
          <p data-adapt className={`justify-self-start ${ADAPT}`}>
            Brooklyn, NY
          </p>
          <p data-adapt className={`justify-self-center ${ADAPT}`}>
            Small-batch gelato
          </p>
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            data-adapt
            className={`justify-self-end text-right hover:underline ${ADAPT}`}
          >
            Follow {siteConfig.instagramHandle} &#8599;
          </a>
        </div>
      </div>
    </>
  );
}
