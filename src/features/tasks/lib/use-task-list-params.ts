"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  applyListChange,
  parseListParams,
  serializeListParams,
} from "@/features/tasks/lib/list-params";
import type { TaskListQuery } from "@/features/tasks/schemas";

export type HistoryMode = "push" | "replace";

/**
 * The URL is the source of truth for the list's search, filter, sort and page.
 * Anything shareable or restorable via Back/Forward lives here, not in React state.
 *
 * Updates use the native History API, which Next.js integrates with `useSearchParams`.
 * `router.push` would instead ask the server to re-render this dynamic route for every
 * keystroke-sized change; the data is already fetched through TanStack Query, so a
 * server round trip would only add latency and bypass the client cache.
 * The server render still happens on a full load, reload or shared link, which is
 * where its prefetch pays off.
 */
export function useTaskListParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const query = useMemo(() => parseListParams(searchParams), [searchParams]);

  const update = useCallback(
    // `push` for deliberate changes (page, filter, sort) so Back/Forward step through
    // them; `replace` for transient or corrective ones (typing, clamping) so they do not
    // flood the history.
    (change: Partial<TaskListQuery>, mode: HistoryMode = "push") => {
      const search = serializeListParams(applyListChange(query, change));
      const url = search ? `${pathname}?${search}` : pathname;
      if (mode === "push") window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    },
    [query, pathname],
  );

  return { query, update };
}
