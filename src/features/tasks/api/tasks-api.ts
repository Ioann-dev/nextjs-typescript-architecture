import { clientEnv } from "@/config/env.client";
import {
  taskListResponseSchema,
  taskSchema,
  type Task,
  type TaskInput,
  type TaskListQuery,
  type TaskListResponse,
  type TaskPatch,
} from "@/features/tasks/schemas";
import { createApiClient } from "@/lib/api";

const client = createApiClient({ baseUrl: clientEnv.NEXT_PUBLIC_API_BASE_URL });

/** Typed, runtime-validated wrappers over the /tasks endpoints. Browser-safe. */
export const tasksApi = {
  list(query: TaskListQuery, signal?: AbortSignal): Promise<TaskListResponse> {
    return client.request({
      path: "/tasks",
      query: {
        ...query,
        status: query.status === "all" ? undefined : query.status,
        q: query.q || undefined,
      },
      schema: taskListResponseSchema,
      signal,
    });
  },

  get(id: string, signal?: AbortSignal): Promise<Task> {
    return client.request({
      path: `/tasks/${encodeURIComponent(id)}`,
      schema: taskSchema,
      signal,
    });
  },

  create(input: TaskInput, signal?: AbortSignal): Promise<Task> {
    return client.request({
      method: "POST",
      path: "/tasks",
      body: input,
      schema: taskSchema,
      signal,
    });
  },

  update(id: string, patch: TaskPatch, signal?: AbortSignal): Promise<Task> {
    return client.request({
      method: "PATCH",
      path: `/tasks/${encodeURIComponent(id)}`,
      body: patch,
      schema: taskSchema,
      signal,
    });
  },

  remove(id: string, signal?: AbortSignal): Promise<void> {
    return client.requestVoid({
      method: "DELETE",
      path: `/tasks/${encodeURIComponent(id)}`,
      signal,
    });
  },
};

export type TasksApi = typeof tasksApi;
