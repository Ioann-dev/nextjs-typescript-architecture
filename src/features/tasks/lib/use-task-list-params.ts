"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  applyListChange,
  parseListParams,
  serializeListParams,
} from "@/features/tasks/lib/list-params";
import type { TaskListQuery } from "@/features/tasks/schemas";

/**
 * The URL is the source of truth for the list's search, filter, sort and page.
 * Anything shareable or restorable via Back/Forward lives here, not in React state.
 */
export function useTaskListParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const query = useMemo(() => parseListParams(searchParams), [searchParams]);

  const update = useCallback(
    (change: Partial<TaskListQuery>) => {
      const search = serializeListParams(applyListChange(query, change));
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [query, pathname, router],
  );

  return { query, update };
}
