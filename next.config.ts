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
  // Uploaded photos are stored by the API. Forward /uploads/* to it so older
  // links like https://your-site/uploads/x.jpg also resolve.
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
    if (!/^https?:\/\//.test(api)) return [];
    return [{ source: "/uploads/:path*", destination: `${api}/uploads/:path*` }];
  },
};

export default nextConfig;
