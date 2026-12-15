"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { taskKeys } from "@/features/tasks/api/query-keys";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import type {
  Task,
  TaskInput,
  TaskListQuery,
  TaskListResponse,
  TaskPatch,
} from "@/features/tasks/schemas";

/** Lists change often and are cheap to refetch; keep them fresh for 15 seconds. */
export const TASK_LIST_STALE_TIME_MS = 15_000;

export function useTasksQuery(query: TaskListQuery) {
  return useQuery({
    queryKey: taskKeys.list(query),
    // TanStack aborts this signal when the query is cancelled or the key changes.
    queryFn: ({ signal }) => tasksApi.list(query, signal),
    staleTime: TASK_LIST_STALE_TIME_MS,
    // Keep showing the previous page while the next one loads: no skeleton flash.
    placeholderData: keepPreviousData,
  });
}

export function useTaskQuery(id: string) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: ({ signal }) => tasksApi.get(id, signal),
  });
}

function invalidateTasks(client: QueryClient) {
  return client.invalidateQueries({ queryKey: taskKeys.all });
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskInput) => tasksApi.create(input),
    // Creation changes totals, ordering and page contents, so refetch rather than guess.
    onSuccess: () => invalidateTasks(client),
  });
}

export function useDeleteTask() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tasksApi.remove(id),
    onSuccess: (_data, id) => {
      client.removeQueries({ queryKey: taskKeys.detail(id) });
      return invalidateTasks(client);
    },
  });
}

interface UpdateVariables {
  id: string;
  patch: TaskPatch;
}

type ListSnapshot = [readonly unknown[], TaskListResponse | undefined][];

/** Applies a patch to a cached task without touching ordering or pagination. */
export function applyPatchToList(
  list: TaskListResponse,
  id: string,
  patch: TaskPatch,
): TaskListResponse {
  return {
    ...list,
    items: list.items.map((task) =>
      task.id === id
        ? {
            ...task,
            title: patch.title ?? task.title,
            description: patch.description ?? task.description,
            status: patch.status ?? task.status,
            priority: patch.priority ?? task.priority,
          }
        : task,
    ),
  };
}

/**
 * Optimistic update. Justified because a status change is a small, predictable,
 * high-frequency edit: the UI reflects it instantly, and on failure the cached
 * lists are restored from a snapshot. Create and delete are not optimistic since
 * they alter totals and pagination, which the server must decide.
 */
export function useUpdateTask() {
  const client = useQueryClient();
  return useMutation<Task, Error, UpdateVariables, { snapshot: ListSnapshot }>({
    mutationFn: ({ id, patch }) => tasksApi.update(id, patch),
    onMutate: async ({ id, patch }) => {
      // Stop in-flight refetches so they cannot overwrite the optimistic value.
      await client.cancelQueries({ queryKey: taskKeys.lists() });
      const snapshot = client.getQueriesData<TaskListResponse>({
        queryKey: taskKeys.lists(),
      });
      client.setQueriesData<TaskListResponse>({ queryKey: taskKeys.lists() }, (list) =>
        list ? applyPatchToList(list, id, patch) : list,
      );
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data);
    },
    // Success or failure, reconcile with the server's truth.
    onSettled: () => invalidateTasks(client),
  });
}
