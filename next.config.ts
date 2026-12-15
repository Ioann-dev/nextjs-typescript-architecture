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
