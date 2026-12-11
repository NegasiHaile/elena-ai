import type { NextConfig } from "next";

// `npm run deploy` builds a static export for GitHub Pages (see scripts/deploy.mjs and src/lib/static.ts).
const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";

const nextConfig: NextConfig = {
  // API route files are named `route.api.ts`, so the static build can leave them out.
  pageExtensions: STATIC ? ["tsx", "ts"] : ["tsx", "ts", "api.ts"],
  ...(STATIC && {
    output: "export",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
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
