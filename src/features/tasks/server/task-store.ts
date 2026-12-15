import "server-only";

import { createSeedTasks } from "@/features/tasks/server/seed";
import { queryTasks } from "@/features/tasks/lib/query-tasks";
import type {
  Task,
  TaskInput,
  TaskListQuery,
  TaskListResponse,
  TaskPatch,
} from "@/features/tasks/schemas";

/**
 * DEMO STORAGE ONLY. Tasks live in this process's memory:
 *  - data is lost on every restart or redeploy,
 *  - each serverless instance would hold its own, diverging copy,
 *  - there is no authentication, ownership or concurrency control.
 * It exists so the front-end architecture can be demonstrated without external
 * services. Replace this module with a real data layer for any production use.
 */
export const MAX_TASKS = 200;

interface TaskStore {
  tasks: Map<string, Task>;
}

// Attached to globalThis so development hot reloads do not reset the data.
const globalForStore = globalThis as typeof globalThis & { __demoTaskStore?: TaskStore };

function getStore(): TaskStore {
  globalForStore.__demoTaskStore ??= {
    tasks: new Map(createSeedTasks().map((task) => [task.id, task])),
  };
  return globalForStore.__demoTaskStore;
}

export function resetTaskStore(): void {
  globalForStore.__demoTaskStore = {
    tasks: new Map(createSeedTasks().map((task) => [task.id, task])),
  };
}

export function listTasks(query: TaskListQuery): TaskListResponse {
  return queryTasks([...getStore().tasks.values()], query);
}

export function getTask(id: string): Task | undefined {
  return getStore().tasks.get(id);
}

export class TaskLimitError extends Error {
  constructor() {
    super(`The demo store is limited to ${MAX_TASKS} tasks.`);
    this.name = "TaskLimitError";
  }
}

export function createTask(input: TaskInput): Task {
  const { tasks } = getStore();
  if (tasks.size >= MAX_TASKS) throw new TaskLimitError();

  const now = new Date().toISOString();
  const task: Task = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  tasks.set(task.id, task);
  return task;
}

export function updateTask(id: string, patch: TaskPatch): Task | undefined {
  const { tasks } = getStore();
  const existing = tasks.get(id);
  if (!existing) return undefined;

  // Field-by-field merge: an explicit `undefined` in the patch must never erase a value.
  const updated: Task = {
    ...existing,
    title: patch.title ?? existing.title,
    description: patch.description ?? existing.description,
    status: patch.status ?? existing.status,
    priority: patch.priority ?? existing.priority,
    updatedAt: new Date().toISOString(),
  };
  tasks.set(id, updated);
  return updated;
}

export function deleteTask(id: string): boolean {
  return getStore().tasks.delete(id);
}
