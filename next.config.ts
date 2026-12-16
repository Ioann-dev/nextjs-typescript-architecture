import type { NextConfig } from "next";

import {
  ASSET_SOURCE,
  buildAssetHeaders,
  buildSecurityHeaders,
  DOCUMENT_SOURCE,
  originOf,
} from "./src/config/security-headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The app uses no next/image, so the optimiser (and its sharp/libvips native binaries,
  // one of which is LGPL-licensed) is switched off. This also removes the /_next/image
  // endpoint and keeps the container image smaller.
  images: { unoptimized: true },
  // Next's file tracing copies `sharp` (an optional dependency of next) and its LGPL-licensed
  // libvips binaries into standalone output even when the optimiser is disabled. Nothing
  // here loads them, so keep them out of the container image.
  outputFileTracingExcludes: {
    "*": [
      "**/node_modules/sharp/**",
      "**/node_modules/.pnpm/sharp@*/**",
      "**/node_modules/.pnpm/@img+*/**",
      "**/node_modules/@img/**",
    ],
  },
  // Opt-in: the Docker build sets NEXT_OUTPUT=standalone. Left off by default because
  // `next start` (used by CI and E2E) is not meant to serve a standalone build.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  async headers() {
    return [
      {
        // Documents, API and other dynamic responses get the full policy set.
        source: DOCUMENT_SOURCE,
        headers: buildSecurityHeaders({
          isProduction: process.env.NODE_ENV === "production",
          apiOrigin: originOf(process.env.NEXT_PUBLIC_API_BASE_URL),
        }),
      },
      { source: ASSET_SOURCE, headers: buildAssetHeaders() },
    ];
  },
};

export default nextConfig;
