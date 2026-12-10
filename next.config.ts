import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1600],
    imageSizes: [48, 64, 96, 128, 200, 300],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  serverExternalPackages: ["sharp", "mysql2"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Keep old Shopify links working (SEO + links already shared on WhatsApp/Instagram).
  async redirects() {
    return [
      { source: "/collections", destination: "/collections/all", permanent: true },
      { source: "/collections/:slug((?!all$).*)", destination: "/collections/all", permanent: true },
      { source: "/collections/:c/products/:slug", destination: "/products/:slug", permanent: true },
      { source: "/account", destination: "/track", permanent: false },
      { source: "/account/:path*", destination: "/track", permanent: false },
      { source: "/pages/contact-us", destination: "/pages/contact", permanent: true },
      { source: "/pages/about", destination: "/pages/about-us", permanent: true },
      { source: "/policies/refund-policy.html", destination: "/policies/refund-policy", permanent: true },
      { source: "/blogs/:path*", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
