import "server-only";

import type { QueryClient } from "@tanstack/react-query";

import { TASK_LIST_STALE_TIME_MS } from "@/features/tasks/api/cache-policy";
import { taskKeys } from "@/features/tasks/api/query-keys";
import type { TaskListQuery } from "@/features/tasks/schemas";
import { listTasks } from "@/features/tasks/server/task-store";

/**
 * Seeds the request's QueryClient with the first page the browser will ask for.
 *
 * Reads the store directly instead of calling our own HTTP API: a server-to-self
 * request would add a network hop and a second serialisation for no benefit. The
 * key is the client's `taskKeys.list(query)` and the result has the same shape as
 * the API response, so hydrated data is indistinguishable from fetched data.
 *
 * `prefetchQuery` never throws. If it fails, nothing is cached and the client
 * fetches (and reports errors) through the normal path.
 */
export async function prefetchTaskList(
  client: QueryClient,
  query: TaskListQuery,
): Promise<void> {
  await client.prefetchQuery({
    queryKey: taskKeys.list(query),
    queryFn: () => listTasks(query),
    staleTime: TASK_LIST_STALE_TIME_MS,
    retry: false,
  });
}
