import { describe, expect, it } from "vitest";

import { navigation } from "@/config/site";

describe("navigation", () => {
  it("includes the components showcase and the tasks demo", () => {
    expect(navigation).toContainEqual({ href: "/components", label: "Components" });
    expect(navigation).toContainEqual({ href: "/tasks", label: "Tasks" });
  });

  it("has unique, root-relative hrefs and unique labels", () => {
    const hrefs = navigation.map((item) => item.href);
    const labels = navigation.map((item) => item.label);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(new Set(labels).size).toBe(labels.length);
    expect(hrefs.every((href) => href.startsWith("/"))).toBe(true);
  });
});
