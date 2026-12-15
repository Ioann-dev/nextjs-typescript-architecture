import { describe, expect, it } from "vitest";

import {
  applyTheme,
  isTheme,
  parseTheme,
  themeInitScript,
  THEME_STORAGE_KEY,
} from "@/lib/theme";

describe("parseTheme", () => {
  it("accepts known themes", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("system")).toBe("system");
  });

  it.each([null, undefined, "", "sepia", 3, {}])(
    "falls back to system for %j",
    (value) => {
      expect(parseTheme(value)).toBe("system");
      expect(isTheme(value)).toBe(false);
    },
  );
});

describe("applyTheme", () => {
  it("sets data-theme for explicit themes and removes it for system", () => {
    const root = document.createElement("html");
    applyTheme("dark", root);
    expect(root.dataset.theme).toBe("dark");
    applyTheme("system", root);
    expect(root).not.toHaveAttribute("data-theme");
  });
});

describe("themeInitScript", () => {
  const run = () => new Function(themeInitScript)();

  it("applies a stored explicit theme before hydration", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    run();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("ignores invalid and system values", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "system");
    run();
    window.localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    run();
    expect(document.documentElement).not.toHaveAttribute("data-theme");
  });
});
