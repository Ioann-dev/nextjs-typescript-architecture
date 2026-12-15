import {
  DEFAULT_TASK_QUERY,
  taskListQuerySchema,
  type TaskListQuery,
} from "@/features/tasks/schemas";

interface ParamsLike {
  entries(): IterableIterator<[string, string]>;
}

/** URL → validated query. Invalid or missing values fall back to defaults. */
export function parseListParams(params: ParamsLike): TaskListQuery {
  return taskListQuerySchema.parse(Object.fromEntries(params.entries()));
}

/** Query → URL. Default values are omitted so shared links stay short and canonical. */
export function serializeListParams(query: TaskListQuery): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_TASK_QUERY) as (keyof TaskListQuery)[]) {
    if (query[key] !== DEFAULT_TASK_QUERY[key]) params.set(key, String(query[key]));
  }
  return params.toString();
}

/**
 * Applies a change to the current query. Changing anything other than the page
 * returns to page 1, because the old page number may no longer exist.
 */
export function applyListChange(
  current: TaskListQuery,
  change: Partial<TaskListQuery>,
): TaskListQuery {
  const next = { ...current, ...change };
  const onlyPageChanged = Object.keys(change).every((key) => key === "page");
  return onlyPageChanged ? next : { ...next, page: change.page ?? 1 };
}

export function hasActiveFilters(query: TaskListQuery): boolean {
  return query.q !== "" || query.status !== "all";
}
