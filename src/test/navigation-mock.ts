import { useMemo, useSyncExternalStore } from "react";

/**
 * Minimal stand-in for `next/navigation`, backed by a real, observable query
 * string so URL-driven state can be tested end to end. Use with:
 *   vi.mock("next/navigation", () => import("@/test/navigation-mock"));
 */
let search = "";
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function setMockSearch(value: string) {
  search = value.replace(/^\?/, "");
  emit();
}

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

const router = {
  replace(url: string) {
    setMockSearch(url.split("?")[1] ?? "");
  },
  push(url: string) {
    setMockSearch(url.split("?")[1] ?? "");
  },
};

export const useRouter = () => router;
