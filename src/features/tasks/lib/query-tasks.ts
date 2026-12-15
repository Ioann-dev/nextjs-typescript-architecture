import type { Task, TaskListQuery, TaskListResponse } from "@/features/tasks/schemas";

const PRIORITY_RANK: Record<Task["priority"], number> = { low: 0, medium: 1, high: 2 };
const STATUS_RANK: Record<Task["status"], number> = { todo: 0, in_progress: 1, done: 2 };

function compare(a: Task, b: Task, field: TaskListQuery["sort"]): number {
  switch (field) {
    case "title":
      return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
    case "priority":
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    case "status":
      return STATUS_RANK[a.status] - STATUS_RANK[b.status];
    case "createdAt":
      return a.createdAt.localeCompare(b.createdAt);
  }
}

/**
 * Pure search, filter, sort and pagination over an in-memory collection.
 * Kept free of I/O so the same rules are trivially unit-testable.
 */
export function queryTasks(
  tasks: readonly Task[],
  query: TaskListQuery,
): TaskListResponse {
  const needle = query.q.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (query.status !== "all" && task.status !== query.status) return false;
    if (!needle) return true;
    return (
      task.title.toLowerCase().includes(needle) ||
      task.description.toLowerCase().includes(needle)
    );
  });

  const direction = query.order === "asc" ? 1 : -1;
  // `id` is the tie-breaker so ordering is deterministic across requests.
  const sorted = [...filtered].sort(
    (a, b) => compare(a, b, query.sort) * direction || a.id.localeCompare(b.id),
  );

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * query.pageSize;

  return {
    items: sorted.slice(start, start + query.pageSize),
    page,
    pageSize: query.pageSize,
    total,
    totalPages,
  };
}
