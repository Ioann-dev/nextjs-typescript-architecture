import { describe, expect, it } from "vitest";
import { z } from "zod";

import { parseEnv } from "@/lib/parse-env";

const schema = z.object({ TOKEN: z.string().min(8) });

describe("parseEnv", () => {
  it("returns parsed data for a valid source", () => {
    expect(parseEnv(schema, { TOKEN: "synthetic-value" }, "test")).toEqual({
      TOKEN: "synthetic-value",
    });
  });

  it("names the variable and label in the error", () => {
    expect(() => parseEnv(schema, {}, "test")).toThrow(
      /Invalid test environment[\s\S]*TOKEN/,
    );
  });

  it("does not leak the rejected value", () => {
    expect(() => parseEnv(schema, { TOKEN: "short" }, "test")).not.toThrow(/short/);
  });
});
