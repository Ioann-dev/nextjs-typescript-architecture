export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "system";
export const THEME_STORAGE_KEY = "theme";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

/** Falls back to the default for anything unexpected (corrupt or tampered storage). */
export function parseTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME;
}

/**
 * "system" is represented by the absence of `data-theme`, letting the
 * `prefers-color-scheme` media query in globals.css decide.
 */
export function applyTheme(theme: Theme, root: HTMLElement): void {
  if (theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
}

/**
 * Runs synchronously in <head> before first paint to avoid a flash of the wrong
 * theme. It duplicates the logic above in ES5-safe form because it executes
 * outside the module system.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
