import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { parseClientEnv } from "@/config/env.client";
import { parseServerEnv } from "@/config/env.server";

function readExample(): Record<string, string> {
  const file = resolve(process.cwd(), ".env.example");
  const entries = readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.startsWith("#"))
    .map((line): [string, string] => {
      const index = line.indexOf("=");
      const value = line.slice(index + 1).replace(/^"(.*)"$/, "$1");
      return [line.slice(0, index), value];
    });
  return Object.fromEntries(entries);
}

describe(".env.example", () => {
  it("is valid against both schemas", () => {
    const example = readExample();
    expect(() => parseServerEnv(example)).not.toThrow();
    expect(() => parseClientEnv(example)).not.toThrow();
  });
});
