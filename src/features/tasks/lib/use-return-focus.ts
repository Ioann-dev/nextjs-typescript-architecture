"use client";

import { useCallback, useRef, type RefObject } from "react";

/**
 * Controlled dialogs have no `DialogTrigger`, so Radix cannot know what to refocus
 * on close and focus falls back to <body>. This remembers the opener and restores
 * it; if the opener no longer exists (e.g. its row was deleted) it falls back to a
 * stable element so keyboard users never lose their place.
 */
export function useReturnFocus(fallback: RefObject<HTMLElement | null>) {
  const opener = useRef<HTMLElement | null>(null);

  const remember = useCallback(() => {
    opener.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const restore = useCallback(
    (event: Event) => {
      event.preventDefault();
      const target = opener.current?.isConnected ? opener.current : fallback.current;
      target?.focus();
      opener.current = null;
    },
    [fallback],
  );

  return { remember, restore };
}
