import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_TAG: "2026-12-10b (talent parser, Groq/OpenRouter)" },
  // Resume / certificate uploads go through the auth proxy; allow up to 6 files of 8 MB.
  experimental: { proxyClientMaxBodySize: "50mb" },
  serverExternalPackages: ["unpdf", "mammoth", "tesseract.js", "@napi-rs/canvas", "@tesseract.js-data/eng"],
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
