import { describe, expect, it } from "vitest";

import { isActivePath } from "@/lib/navigation";

describe("isActivePath", () => {
  it("matches the root only exactly", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/architecture", "/")).toBe(false);
  });

  it("matches an exact path", () => {
    expect(isActivePath("/architecture", "/architecture")).toBe(true);
  });

  it("matches nested routes", () => {
    expect(isActivePath("/architecture/details", "/architecture")).toBe(true);
  });

  it("does not match paths that merely share a prefix", () => {
    expect(isActivePath("/architecture-notes", "/architecture")).toBe(false);
  });
});
