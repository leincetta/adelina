import { Header } from "@/components/Header";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { PintDropBanner } from "@/components/PintDropBanner";
import { FruitPile } from "@/components/mood/FruitPile";
import { allTopics, cutoutsOf } from "@/lib/figma-photos";

// Everything in the Vibe section that can fall into the pile at the bottom of a page.
const PILE = cutoutsOf("vibe").map(({ src, w, h, cm, tags, shape }) => ({ src, w, h, cm, tags, shape }));
// Every cut-out on the site: whatever is floating on a page when the pile drops falls too.
const FLOATING = [...new Set(cutoutsOf(...allTopics()).map((c) => c.src))];

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Header />
      {/* overflow-y-clip: photos hanging off the last section can't stretch the page past its end
          (clip, not hidden, so sticky scenes keep working). */}
      <main className="flex-1 overflow-y-clip">{children}</main>
      <FruitPile cutouts={PILE} floating={FLOATING} />
      <PintDropBanner />
      <GoogleAnalytics />
    </div>
  );
}
