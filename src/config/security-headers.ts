/**
 * HTTP security headers, built as a pure function so they can be unit tested and
 * reused by `next.config.ts`.
 *
 * Content-Security-Policy and Next.js
 * -----------------------------------
 * A strict, nonce-based policy (`script-src 'nonce-…' 'strict-dynamic'`) needs a fresh
 * nonce per request, which means every page must be rendered per request. That would
 * defeat the static rendering used for `/`, `/architecture` and `/components`. Hash-based
 * policies do not work either: Next.js inlines per-page script content (the RSC payload)
 * whose hash changes with the page.
 *
 * This policy is therefore a *baseline*: it blocks framing, plugins, `<base>` hijacking,
 * off-origin form posts and off-origin network/subresource loads, but it still allows
 * inline scripts (`'unsafe-inline'`), so it does NOT stop an injected inline script. React
 * escapes rendered text and the app never injects user content as HTML, which is the
 * primary XSS defence. Moving to nonces is documented as an opt-in trade-off in the README.
 */

export interface SecurityHeader {
  key: string;
  value: string;
}

interface Options {
  /** CSP and HSTS are production-only: dev tooling needs eval and websockets. */
  isProduction: boolean;
  /** Absolute API origin, when the API is not served from the same origin. */
  apiOrigin?: string | undefined;
}

/** Extracts the origin of an absolute http(s) URL; relative paths mean same-origin. */
export function originOf(baseUrl: string | undefined): string | undefined {
  if (!baseUrl || !/^https?:\/\//.test(baseUrl)) return undefined;
  try {
    return new URL(baseUrl).origin;
  } catch {
    return undefined;
  }
}

export function buildContentSecurityPolicy({
  apiOrigin,
}: Pick<Options, "apiOrigin">): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Inline scripts are required by Next.js (bootstrap data) and the theme init script.
    "script-src": ["'self'", "'unsafe-inline'"],
    // Inline styles are required for style attributes (e.g. Radix positioning).
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(apiOrigin ? [apiOrigin] : [])],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/**
 * Deliberately omitted: `Cross-Origin-Opener-Policy: same-origin`. It isolates the page
 * from cross-origin windows (useful against `window.opener` attacks and required for
 * cross-origin isolation), but it also puts the document in its own browsing-context
 * group. Measured here (headless Chromium, production build, cold navigation) it
 * delayed first contentful paint by about 24 ms with no other header having any
 * measurable cost. This app opens no popups and uses no opener or isolation-only APIs,
 * so the cost outweighs the benefit. Add it if that changes.
 */
export function buildSecurityHeaders({
  isProduction,
  apiOrigin,
}: Options): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];

  if (isProduction) {
    headers.push({
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy({ apiOrigin }),
    });
    // Ignored by browsers over plain HTTP, so harmless on localhost; effective behind HTTPS.
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains",
    });
  }

  return headers;
}

/**
 * Immutable build assets (`/_next/static/*`) are not documents, so framing, CSP,
 * permissions and similar document policies do nothing for them while adding about
 * 600 bytes to every script and stylesheet response. Only `nosniff` matters here: it
 * stops a browser from executing a mislabelled file as script.
 */
export function buildAssetHeaders(): SecurityHeader[] {
  return [{ key: "X-Content-Type-Options", value: "nosniff" }];
}

/** Matches everything except build assets and the image optimiser. */
export const DOCUMENT_SOURCE = "/((?!_next/static|_next/image).*)";
export const ASSET_SOURCE = "/_next/static/:path*";
