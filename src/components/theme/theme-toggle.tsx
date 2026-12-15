"use client";

import { useSyncExternalStore } from "react";

import {
  getServerTheme,
  readStoredTheme,
  setTheme,
  subscribeToTheme,
} from "@/components/theme/theme-store";
import { cn } from "@/lib/cn";
import { THEMES, type Theme } from "@/lib/theme";

const labels: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

/**
 * Native radio inputs inside a fieldset: the browser provides arrow-key
 * navigation and group semantics. The persisted value is read through
 * useSyncExternalStore so server and first client render agree ("system").
 */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, readStoredTheme, getServerTheme);

  return (
    <fieldset className="border-border flex rounded-md border p-0.5">
      <legend className="sr-only">Colour theme</legend>
      {THEMES.map((option) => (
        <label
          key={option}
          className={cn(
            "has-[:focus-visible]:outline-ring flex min-h-9 cursor-pointer items-center rounded-sm px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
            theme === option
              ? "bg-accent text-accent-foreground"
              : "text-muted hover:text-foreground",
          )}
        >
          <input
            type="radio"
            name="theme"
            value={option}
            checked={theme === option}
            onChange={() => setTheme(option)}
            className="sr-only"
          />
          {labels[option]}
        </label>
      ))}
    </fieldset>
  );
}
