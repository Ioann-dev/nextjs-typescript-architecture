import { describe, expect, it } from "vitest";

import { parseClientEnv } from "@/config/env.client";

describe("parseClientEnv", () => {
  it("applies defaults when variables are absent", () => {
    const env = parseClientEnv({});
    expect(env.NEXT_PUBLIC_SITE_NAME).toBe("Next.js TypeScript Architecture");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("accepts explicit values", () => {
    const env = parseClientEnv({
      NEXT_PUBLIC_SITE_NAME: "Example",
      NEXT_PUBLIC_SITE_URL: "https://example.test",
    });
    expect(env.NEXT_PUBLIC_SITE_NAME).toBe("Example");
  });

  it("defaults the API base URL to the same-origin demo API", () => {
    expect(parseClientEnv({}).NEXT_PUBLIC_API_BASE_URL).toBe("/api");
  });

  it("accepts relative and absolute API base URLs", () => {
    expect(
      parseClientEnv({ NEXT_PUBLIC_API_BASE_URL: "/v1" }).NEXT_PUBLIC_API_BASE_URL,
    ).toBe("/v1");
    expect(
      parseClientEnv({ NEXT_PUBLIC_API_BASE_URL: "https://api.example.test" })
        .NEXT_PUBLIC_API_BASE_URL,
    ).toBe("https://api.example.test");
  });

  it("rejects an API base URL that is neither relative nor http(s)", () => {
    expect(() => parseClientEnv({ NEXT_PUBLIC_API_BASE_URL: "ftp://x" })).toThrow(
      /NEXT_PUBLIC_API_BASE_URL/,
    );
    expect(() => parseClientEnv({ NEXT_PUBLIC_API_BASE_URL: "api" })).toThrow(
      /NEXT_PUBLIC_API_BASE_URL/,
    );
  });

  it("rejects an invalid URL", () => {
    expect(() => parseClientEnv({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("rejects a blank site name", () => {
    expect(() => parseClientEnv({ NEXT_PUBLIC_SITE_NAME: "   " })).toThrow(
      /NEXT_PUBLIC_SITE_NAME/,
    );
  });
});
