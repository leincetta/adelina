import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Pint Club is on the back burner: /join is kept in the code but not shown,
  // and old links go to Instagram, where the next drops are announced. Remove
  // this to bring it back.
  async redirects() {
    return [{ source: "/join", destination: "https://www.instagram.com/adelina.nyc", permanent: false }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },
};

export default nextConfig;
