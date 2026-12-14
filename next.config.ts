import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // product/banner photos uploaded from the admin panel live in Vercel Blob
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  experimental: {
    serverActions: {
      // product photos are shrunk in the browser first; this leaves room for a few of them in one save
      // (Vercel itself refuses request bodies over 4.5 MB)
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
