import { describe, expect, it } from "vitest";

import {
  ASSET_SOURCE,
  buildAssetHeaders,
  buildContentSecurityPolicy,
  DOCUMENT_SOURCE,
  buildSecurityHeaders,
  originOf,
} from "@/config/security-headers";

const headerMap = (isProduction: boolean, apiOrigin?: string) =>
  Object.fromEntries(
    buildSecurityHeaders({ isProduction, apiOrigin }).map((header) => [
      header.key,
      header.value,
    ]),
  );

describe("buildSecurityHeaders", () => {
  it("always sets the baseline protections", () => {
    const headers = headerMap(false);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(headers["Permissions-Policy"]).toMatch(/camera=\(\)/);
  });

  it("does not set COOP: it measurably delayed first paint and this app has no opener use case", () => {
    expect(headerMap(true)).not.toHaveProperty("Cross-Origin-Opener-Policy");
  });

  it("adds CSP and HSTS only in production, since dev tooling needs eval and websockets", () => {
    expect(headerMap(false)).not.toHaveProperty("Content-Security-Policy");
    expect(headerMap(false)).not.toHaveProperty("Strict-Transport-Security");
    expect(headerMap(true)).toHaveProperty("Content-Security-Policy");
    expect(headerMap(true)["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
  });

  it("has no duplicate header names", () => {
    const keys = buildSecurityHeaders({ isProduction: true }).map((header) => header.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("buildContentSecurityPolicy", () => {
  const policy = buildContentSecurityPolicy({});
  const directive = (name: string) =>
    policy.split("; ").find((part) => part.startsWith(`${name} `));

  it("denies framing, plugins and base-tag hijacking", () => {
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive("object-src")).toBe("object-src 'none'");
    expect(directive("base-uri")).toBe("base-uri 'self'");
    expect(directive("form-action")).toBe("form-action 'self'");
  });

  it("restricts everything else to the same origin and never uses a wildcard", () => {
    expect(directive("default-src")).toBe("default-src 'self'");
    expect(directive("connect-src")).toBe("connect-src 'self'");
    expect(policy).not.toMatch(/(^|\s)\*(\s|;|$)/);
    expect(policy).not.toContain("unsafe-eval");
  });

  it("documents the known weakness: inline scripts are allowed", () => {
    expect(directive("script-src")).toContain("'unsafe-inline'");
  });

  it("allows a separate API origin for connections only", () => {
    const withApi = buildContentSecurityPolicy({ apiOrigin: "https://api.example.test" });
    expect(withApi).toContain("connect-src 'self' https://api.example.test");
    expect(withApi).not.toMatch(/script-src[^;]*api\.example\.test/);
  });
});

describe("originOf", () => {
  it("returns the origin of absolute URLs and nothing for relative paths", () => {
    expect(originOf("https://api.example.test/v1/")).toBe("https://api.example.test");
    expect(originOf("/api")).toBeUndefined();
    expect(originOf(undefined)).toBeUndefined();
    expect(originOf("ftp://example.test")).toBeUndefined();
  });
});

describe("asset headers", () => {
  it("send only nosniff, keeping static responses small", () => {
    expect(buildAssetHeaders()).toEqual([
      { key: "X-Content-Type-Options", value: "nosniff" },
    ]);
  });

  it("route documents and assets to different header sets without overlap", () => {
    // The source is a regular-expression-style pattern; Next anchors it to the whole path.
    const documents = new RegExp(`^${DOCUMENT_SOURCE}$`);
    expect(ASSET_SOURCE).toBe("/_next/static/:path*");
    expect(documents.test("/_next/static/chunks/a.js")).toBe(false);
    expect(documents.test("/tasks")).toBe(true);
    expect(documents.test("/api/tasks")).toBe(true);
    expect(documents.test("/")).toBe(true);
  });
});
