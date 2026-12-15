import { Header } from "@/components/Header";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { PintDropBanner } from "@/components/PintDropBanner";
import { siteConfig } from "@/lib/site-config";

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
      {siteConfig.shopOpen && <PintDropBanner />}
      <GoogleAnalytics />
    </div>
  );
}
