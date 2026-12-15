import type { TaskListQuery } from "@/features/tasks/schemas";

/**
 * Hierarchical, typed query keys. Invalidating `taskKeys.all` refreshes every
 * task query; `taskKeys.lists()` refreshes only collections.
 */
export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (query: TaskListQuery) => [...taskKeys.lists(), query] as const,
  details: () => [...taskKeys.all, "detail"] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
};
