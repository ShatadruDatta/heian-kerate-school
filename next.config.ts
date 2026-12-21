import type { NextConfig } from "next";

// Gallery photos are served from this project's public "gallery" storage bucket, and nowhere else.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/gallery/**`)] : [],
  },
  partialPrefetching: true,
  // The export PDFs read their fonts from disk at request time; make sure they ship with each route.
  outputFileTracingIncludes: {
    "/admin/reports/export": ["./src/lib/reports/fonts/*.ttf"],
    "/admin/overdue/export": ["./src/lib/reports/fonts/*.ttf"],
    "/admin/invoices/export": ["./src/lib/reports/fonts/*.ttf"],
    "/admin/receipts/export": ["./src/lib/reports/fonts/*.ttf"],
    "/admin/students/export": ["./src/lib/reports/fonts/*.ttf"],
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
