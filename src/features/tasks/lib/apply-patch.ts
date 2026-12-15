import type { Task, TaskPatch } from "@/features/tasks/schemas";

/**
 * Applies a partial update to a task. Shared by the server store and the client's
 * optimistic cache update so both sides merge identically.
 *
 * Field by field on purpose: spreading the patch would let an explicit `undefined`
 * erase an existing value. Server-owned fields (`id`, `createdAt`, `updatedAt`) are
 * never touched here.
 */
export function applyTaskPatch(task: Task, patch: TaskPatch): Task {
  return {
    ...task,
    title: patch.title ?? task.title,
    description: patch.description ?? task.description,
    status: patch.status ?? task.status,
    priority: patch.priority ?? task.priority,
  };
}
