import Link from "next/link";

/** A starburst sticker, slapped on at an angle. The main call to action of a section. */
export function Sticker({
  href,
  label,
  rotate = 12,
  className = "",
  display = "grid",
}: {
  href: string;
  label: string;
  rotate?: number;
  className?: string;
  /** Display utility, so a sticker can be hidden on small screens ("hidden md:grid"). */
  display?: string;
}) {
  const points = Array.from({ length: 32 }, (_, i) => {
    const r = i % 2 === 0 ? 50 : 43;
    const a = (Math.PI * i) / 16;
    return `${50 + r * Math.sin(a)},${50 - r * Math.cos(a)}`;
  }).join(" ");

  return (
    <Link
      href={href}
      className={`lore-float lore-front group absolute ${display} aspect-square place-items-center ${className}`}
      style={{ rotate: `${rotate}deg` }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-[0_14px_20px_rgba(20,10,5,0.3)] transition-transform duration-500 group-hover:rotate-12" aria-hidden="true">
        <polygon points={points} fill="var(--color-crema)" />
      </svg>
      <span className="relative px-[14%] text-center font-[family-name:var(--font-teka)] text-small uppercase leading-[0.95] text-cherry">
        {label}
      </span>
    </Link>
  );
}
