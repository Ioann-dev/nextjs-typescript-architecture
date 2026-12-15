import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  useCreateTask,
  useDeleteTask,
  useTasksQuery,
  useUpdateTask,
} from "@/features/tasks/api/hooks";
import { taskKeys } from "@/features/tasks/api/query-keys";
import {
  DEFAULT_TASK_QUERY,
  type TaskListQuery,
  type TaskListResponse,
} from "@/features/tasks/schemas";
import { resetTaskStore } from "@/features/tasks/server/task-store";
import { createApiFetch, failingResponse } from "@/test/api-fetch";
import { createTestQueryClient, queryWrapper } from "@/test/render-with-query";

const query: TaskListQuery = DEFAULT_TASK_QUERY;
const newTask = {
  title: "Hook created task",
  description: "",
  status: "todo",
  priority: "low",
} as const;

let apiFetch: ReturnType<typeof createApiFetch>;
const calls = (method: string) =>
  apiFetch.mock.calls.filter(([, init]) => (init?.method ?? "GET") === method).length;

beforeEach(() => {
  resetTaskStore();
  apiFetch = createApiFetch();
  vi.stubGlobal("fetch", apiFetch);
});

describe("useTasksQuery", () => {
  it("loads and validates a page of tasks", async () => {
    const { result } = renderHook(() => useTasksQuery(query), {
      wrapper: queryWrapper(createTestQueryClient()),
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ total: 18, page: 1 });
  });

  it("deduplicates identical concurrent requests", async () => {
    const { result } = renderHook(
      () => [useTasksQuery(query), useTasksQuery(query)] as const,
      {
        wrapper: queryWrapper(createTestQueryClient()),
      },
    );

    await waitFor(() =>
      expect(result.current[0].isSuccess && result.current[1].isSuccess).toBe(true),
    );
    expect(calls("GET")).toBe(1);
  });

  it("serves fresh data from cache without refetching", async () => {
    const client = createTestQueryClient();
    const first = renderHook(() => useTasksQuery(query), {
      wrapper: queryWrapper(client),
    });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    first.unmount();

    const second = renderHook(() => useTasksQuery(query), {
      wrapper: queryWrapper(client),
    });
    expect(second.result.current.data?.total).toBe(18);
    expect(second.result.current.isFetching).toBe(false);
    expect(calls("GET")).toBe(1);
  });

  it("caches each distinct query under its own key", async () => {
    const client = createTestQueryClient();
    const { rerender } = renderHook(({ q }) => useTasksQuery(q), {
      wrapper: queryWrapper(client),
      initialProps: { q: query },
    });
    await waitFor(() => expect(client.getQueryData(taskKeys.list(query))).toBeDefined());

    const filtered = { ...query, status: "done" } as const;
    rerender({ q: filtered });
    await waitFor(() =>
      expect(client.getQueryData(taskKeys.list(filtered))).toBeDefined(),
    );
    expect(client.getQueryCache().findAll({ queryKey: taskKeys.lists() })).toHaveLength(
      2,
    );
  });

  it("retries transient server failures, then reports the error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => failingResponse(503)),
    );
    const { result } = renderHook(() => useTasksQuery(query), {
      wrapper: queryWrapper(createTestQueryClient()),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(3); // initial attempt + 2 retries
  });

  it("does not retry client errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => failingResponse(404)),
    );
    const { result } = renderHook(() => useTasksQuery(query), {
      wrapper: queryWrapper(createTestQueryClient()),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });

  it("aborts the in-flight request when the query is cancelled", async () => {
    let signal: AbortSignal | null | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        signal = init?.signal;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        });
      }),
    );
    const client = createTestQueryClient();
    renderHook(() => useTasksQuery(query), { wrapper: queryWrapper(client) });
    await waitFor(() => expect(signal).toBeDefined());

    await act(() => client.cancelQueries());
    expect(signal?.aborted).toBe(true);
  });
});

describe("mutations and cache invalidation", () => {
  it("creating a task refreshes cached lists", async () => {
    const client = createTestQueryClient();
    const { result } = renderHook(
      () => ({ list: useTasksQuery(query), create: useCreateTask() }),
      {
        wrapper: queryWrapper(client),
      },
    );
    await waitFor(() => expect(result.current.list.data?.total).toBe(18));

    await act(() => result.current.create.mutateAsync(newTask));

    await waitFor(() => expect(result.current.list.data?.total).toBe(19));
    expect(calls("POST")).toBe(1);
    expect(calls("GET")).toBe(2);
  });

  it("deleting a task refreshes lists and drops its detail cache", async () => {
    const client = createTestQueryClient();
    client.setQueryData(taskKeys.detail("task-001"), { stale: true });
    const { result } = renderHook(
      () => ({ list: useTasksQuery(query), remove: useDeleteTask() }),
      {
        wrapper: queryWrapper(client),
      },
    );
    await waitFor(() => expect(result.current.list.data?.total).toBe(18));

    await act(() => result.current.remove.mutateAsync("task-001"));

    await waitFor(() => expect(result.current.list.data?.total).toBe(17));
    expect(client.getQueryData(taskKeys.detail("task-001"))).toBeUndefined();
  });

  it("does not retry failed mutations", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => failingResponse(500)),
    );
    const { result } = renderHook(() => useCreateTask(), {
      wrapper: queryWrapper(createTestQueryClient()),
    });

    await act(async () => {
      await result.current.mutateAsync(newTask).catch(() => undefined);
    });
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });
});

describe("useUpdateTask optimistic updates", () => {
  function deferredPatch() {
    let settle: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      settle = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
        init?.method === "PATCH" ? pending : apiFetch(input, init),
      ),
    );
    return settle;
  }

  const firstItem = (client: ReturnType<typeof createTestQueryClient>) =>
    client.getQueryData<TaskListResponse>(taskKeys.list(query))?.items[0];

  it("shows the change immediately and keeps it when the server accepts", async () => {
    const settle = deferredPatch();
    const client = createTestQueryClient();
    const { result } = renderHook(
      () => ({ list: useTasksQuery(query), update: useUpdateTask() }),
      {
        wrapper: queryWrapper(client),
      },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const target = firstItem(client);
    expect(target?.status).toBe("todo");

    act(() =>
      result.current.update.mutate({ id: target?.id ?? "", patch: { status: "done" } }),
    );
    await waitFor(() => expect(firstItem(client)?.status).toBe("done")); // before any response
    expect(result.current.update.isPending).toBe(true);

    await act(async () => {
      settle(
        await apiFetch(`/api/tasks/${target?.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "done" }),
        }),
      );
    });
    await waitFor(() => expect(result.current.update.isSuccess).toBe(true));
    await waitFor(() => expect(firstItem(client)?.status).toBe("done"));
  });

  it("rolls back to the previous value when the server rejects", async () => {
    const settle = deferredPatch();
    const client = createTestQueryClient();
    const { result } = renderHook(
      () => ({ list: useTasksQuery(query), update: useUpdateTask() }),
      {
        wrapper: queryWrapper(client),
      },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    const target = firstItem(client);

    act(() =>
      result.current.update.mutate({ id: target?.id ?? "", patch: { status: "done" } }),
    );
    await waitFor(() => expect(firstItem(client)?.status).toBe("done"));

    await act(async () => settle(failingResponse(500)));
    await waitFor(() => expect(result.current.update.isError).toBe(true));
    await waitFor(() => expect(firstItem(client)?.status).toBe(target?.status));
  });
});
