import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: "standalone" }),
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Compress all responses
  compress: true,
  // Reduce JS payload – inline small source maps in dev only
  productionBrowserSourceMaps: false,
  images: {
    // Use Next.js <Image> optimisation for all external domains
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
    // Serve modern WebP/AVIF automatically
    formats: ["image/avif", "image/webp"],
    // Allow browser to cache optimised images for 24 h
    minimumCacheTTL: 86400,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // HTTP cache headers for static assets (production only so Next.js dev HMR & chunks never break)
  async headers() {
    if (process.env.NODE_ENV !== "production") {
      return [];
    }
    return [
      {
        source: "/(.*)\\.(png|jpg|jpeg|webp|avif|svg|ico|woff2)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/_next/static/(.*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
