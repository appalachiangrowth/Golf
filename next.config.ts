import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Runs as a full Next.js server (`next start`), e.g. under PM2 next to the
  // Salem Golf Zone API. Booking data comes from NEXT_PUBLIC_API_URL.
  // Keep clean /lessons/ style URLs
  trailingSlash: true,
  images: {
    unoptimized: true,
    // Curated photography is served straight from Unsplash's CDN
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  reactStrictMode: true,
};

export default nextConfig;
