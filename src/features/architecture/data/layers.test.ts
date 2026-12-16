import { describe, expect, it } from "vitest";

import { architectureLayers } from "@/features/architecture/data/layers";

describe("architectureLayers", () => {
  it("uses unique ids", () => {
    const ids = architectureLayers.map((layer) => layer.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every layer at a path under src/", () => {
    for (const layer of architectureLayers) {
      expect(layer.path.startsWith("src/")).toBe(true);
    }
  });
});
