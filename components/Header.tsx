"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { siteConfig } from "@/lib/site-config";

/** English only for now. */
const LEFT_LINKS = [
  { href: "/stories", en: "Stories" },
  { href: "/flavors", en: "Flavors" },
];
const RIGHT_LINKS = [
  { href: "/shop", en: "Shop" },
  { href: "/book", en: "Contact" },
];
const ALL_LINKS = [...LEFT_LINKS, ...RIGHT_LINKS];

const SHRINK_AT = 40;

type Tone = "dark" | "light";

/**
 * No bar, no background: the logo sits big in the middle and the links sit in
 * the corners, right on top of whatever color is underneath. A thin strip in
 * the bottom corners does the same. Both switch to light text over dark
 * sections (anything marked data-header-tone="light").
 */
export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [topTone, setTopTone] = useState<Tone>("dark");
  const [bottomTone, setBottomTone] = useState<Tone>("dark");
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

    const toneAt = (y: number): Tone => {
      for (const el of document.elementsFromPoint(window.innerWidth / 2, y)) {
        if (el.closest("[data-site-chrome]")) continue;
        const marked = el.closest<HTMLElement>("[data-header-tone]");
        return marked?.dataset.headerTone === "light" ? "light" : "dark";
      }
      return "dark";
    };

    const update = () => {
      setScrolled(window.scrollY > SHRINK_AT);
      setTopTone(toneAt(40));
      setBottomTone(toneAt(window.innerHeight - 20));
      ticking = false;
    };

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
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const close = () => setOpen(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const toneClass = (tone: Tone) => (open || tone === "dark" ? "text-tinta" : "text-crema");
  // The logo is painted with var(--color-cherry); pointing it at currentColor lets it follow the tone.
  const logoStyle = { "--color-cherry": "currentColor" } as CSSProperties;

  const corner = (links: typeof LEFT_LINKS, align: "left" | "right") => (
    <nav className={`hidden md:flex items-center gap-8 lg:gap-12 ${align === "right" ? "justify-end" : ""}`}>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`group text-small font-medium leading-none ${align === "right" ? "text-right" : ""}`}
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
        className={`pointer-events-none fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${toneClass(topTone)}`}
      >
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start px-5 pt-5 sm:px-8 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          {corner(LEFT_LINKS, "left")}
          <span className="md:hidden" />

          <Link href="/" onClick={close} aria-label="Adelina, home" style={logoStyle} className="justify-self-center">
            <Logo
              className={`w-auto transition-[height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                scrolled ? "h-10 sm:h-12" : "h-14 sm:h-20 md:h-24"
              }`}
            />
          </Link>

          {corner(RIGHT_LINKS, "right")}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="relative z-[60] flex h-8 w-8 flex-col items-center justify-center gap-1.5 justify-self-end md:hidden"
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
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-[47] hidden transition-colors duration-300 md:block ${toneClass(bottomTone)}`}
      >
        <div className="grid w-full grid-cols-3 items-end px-8 pb-5 text-small font-medium leading-none [&_a]:pointer-events-auto">
          <p>
            Brooklyn, NY
          </p>
          <p className="text-center">
            Small-batch gelato
          </p>
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            className="justify-self-end text-right hover:underline"
          >
            Follow {siteConfig.instagramHandle} &#8599;
          </a>
        </div>
      </div>
    </>
  );
}
