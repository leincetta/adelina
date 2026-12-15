"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type BannerDrop = { id: string; flavorName: string; quantityAvailable: number; price: number };

const STORAGE_KEY = "adelina-pint-banner-dismissed";

/**
 * Pops up on every page (except the shop itself) whenever there are pints in
 * the case: how many are left, which flavors, and a straight line to the shop.
 * Dismissing it hides it until a new drop goes live.
 */
export function PintDropBanner() {
  const pathname = usePathname();
  const [drops, setDrops] = useState<BannerDrop[]>([]);
  const [visible, setVisible] = useState(false);

  const dropKey = drops.map((d) => d.id).sort().join(",");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pint-drops")
      .then((r) => (r.ok ? r.json() : { drops: [] }))
      .then((data: { drops: BannerDrop[] }) => {
        if (cancelled || !data.drops?.length) return;
        setDrops(data.drops);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dropKey) return;
    if (window.localStorage.getItem(STORAGE_KEY) === dropKey) return;
    const timer = window.setTimeout(() => setVisible(true), 900);
    return () => window.clearTimeout(timer);
  }, [dropKey]);

  if (!drops.length || pathname.startsWith("/shop")) return null;

  const total = drops.reduce((sum, d) => sum + d.quantityAvailable, 0);

  const dismiss = () => {
    window.localStorage.setItem(STORAGE_KEY, dropKey);
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label="Pints available now"
      className={`fixed inset-x-3 bottom-3 z-[48] sm:inset-x-auto sm:right-6 sm:bottom-6 md:bottom-20 sm:w-[24rem] bg-[var(--color-cherry)] text-[var(--color-bone)] shadow-[0_20px_60px_-15px_rgba(36,27,20,0.55)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
      }`}
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close"
        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center text-body leading-none opacity-80 hover:opacity-100"
      >
        &times;
      </button>

      <div className="p-6 pr-12">
        <p className="text-small uppercase tracking-[0.02em] opacity-80">In the freezer right now</p>
        <p className="mt-2 font-[family-name:var(--font-teka)] text-display leading-[0.9]">
          {total === 1 ? "Last pint." : `${total} pints left.`}
        </p>

        <ul className="mt-4 space-y-1 text-body">
          {drops.map((d) => (
            <li key={d.id} className="flex items-baseline justify-between gap-4">
              <span>{d.flavorName}</span>
              <span className="text-small opacity-80">
                {d.quantityAvailable} left · ${d.price}
              </span>
            </li>
          ))}
        </ul>

        <Link
          href="/shop"
          onClick={() => setVisible(false)}
          className="mt-5 inline-block bg-[var(--color-bone)] px-6 py-3 text-small font-medium text-[var(--color-cherry)] transition-colors hover:bg-[var(--color-tinta)] hover:text-[var(--color-bone)]"
        >
          Get yours before they’re gone &rarr;
        </Link>
      </div>
    </aside>
  );
}
