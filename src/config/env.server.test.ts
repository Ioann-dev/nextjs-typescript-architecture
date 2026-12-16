import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/config/env.server";

describe("parseServerEnv", () => {
  it("applies defaults", () => {
    expect(parseServerEnv({})).toEqual({ APP_ENV: "development", LOG_LEVEL: "info" });
  });

  it("accepts valid values", () => {
    expect(parseServerEnv({ APP_ENV: "production", LOG_LEVEL: "error" })).toEqual({
      APP_ENV: "production",
      LOG_LEVEL: "error",
    });
  });

  it("rejects values outside the allowed set", () => {
    expect(() => parseServerEnv({ APP_ENV: "staging" })).toThrow(/APP_ENV/);
    expect(() => parseServerEnv({ LOG_LEVEL: "verbose" })).toThrow(/LOG_LEVEL/);
  });
});
