import { z } from "zod";
import { describe, expect, it } from "vitest";

import "@/lib/zod-config";

describe("zod-config", () => {
  it("disables Zod's eval-based JIT in the browser so a strict CSP needs no 'unsafe-eval'", () => {
    expect(typeof window).toBe("object"); // jsdom
    expect(z.config().jitless).toBe(true);
  });
});
