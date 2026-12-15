import { useMemo, useSyncExternalStore } from "react";

/**
 * Minimal stand-in for `next/navigation`, backed by a real, observable query
 * string so URL-driven state can be tested end to end. Use with:
 *   vi.mock("next/navigation", () => import("@/test/navigation-mock"));
 */
let search = "";
/** Every navigation the code under test performed, in order. */
export const navigationLog: { type: "push" | "replace"; url: string }[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

// Capture the real History API before patching it below.
const realPushState = window.history.pushState.bind(window.history);
const realReplaceState = window.history.replaceState.bind(window.history);

/** Sets the URL (and the mock's observable copy) without recording a navigation. */
export function setMockSearch(value: string) {
  search = value.replace(/^\?/, "");
  realReplaceState(null, "", search ? `/tasks?${search}` : "/tasks");
  emit();
}

// Code under test updates the URL through the native History API (as Next.js
// supports). Intercept it so `useSearchParams` observes the change and tests can
// assert whether an entry was pushed or replaced.
window.history.pushState = (data, unused, url) => {
  realPushState(data, unused, url);
  navigationLog.push({ type: "push", url: String(url) });
  search = window.location.search.replace(/^\?/, "");
  emit();
};
window.history.replaceState = (data, unused, url) => {
  realReplaceState(data, unused, url);
  navigationLog.push({ type: "replace", url: String(url) });
  search = window.location.search.replace(/^\?/, "");
  emit();
};

export function getMockSearch(): string {
  return search;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSearchParams() {
  const current = useSyncExternalStore(
    subscribe,
    () => search,
    () => search,
  );
  return useMemo(() => new URLSearchParams(current), [current]);
}

export const usePathname = () => "/tasks";
