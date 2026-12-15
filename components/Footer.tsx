import Link from "next/link";
import { siteConfig } from "@/lib/site-config";
import { Logo } from "./Logo";
import { SignupForm } from "./SignupForm";

export function Footer() {
  return (
    <footer className="border-t border-content/10 bg-surface">
      <div className="w-full px-5 sm:px-8 py-14 flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo className="h-10 sm:h-11 w-auto" />
          <p className="mt-3 text-small text-content-dim">{siteConfig.city}</p>
        </div>

        <div className="flex flex-col gap-2 text-small">
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-content-dim hover:text-content transition-colors"
          >
            {siteConfig.email}
          </a>
          <a
            href={siteConfig.instagram}
            target="_blank"
            rel="noreferrer noopener"
            className="text-content-dim hover:text-content transition-colors"
          >
            {siteConfig.instagramHandle}
          </a>
          <SignupForm variant="link" />
        </div>

        <nav className="flex gap-6 text-small uppercase tracking-[0.02em] text-content-dim">
          <Link href="/stories" className="hover:text-content transition-colors">
            Stories
          </Link>
          <Link href="/shop" className="hover:text-content transition-colors">
            Shop
          </Link>
          <Link href="/story#what-i-make" className="hover:text-content transition-colors">
            What I make
          </Link>
          <Link href="/story" className="hover:text-content transition-colors">
            About
          </Link>
          <Link href="/book" className="hover:text-content transition-colors">
            Gelato for your event
          </Link>
        </nav>
      </div>

      <div className="w-full px-5 sm:px-8 pb-8">
        <p className="text-small tracking-[0.02em] text-content-dim/60">
          &copy; {new Date().getFullYear()} {siteConfig.name}. Made by hand in Brooklyn.
        </p>
      </div>
    </footer>
  );
}
