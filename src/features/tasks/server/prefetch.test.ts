// @vitest-environment node
import { dehydrate } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { taskKeys } from "@/features/tasks/api/query-keys";
import { DEFAULT_TASK_QUERY, taskListResponseSchema } from "@/features/tasks/schemas";
import { prefetchTaskList } from "@/features/tasks/server/prefetch";
import * as store from "@/features/tasks/server/task-store";
import { createQueryClient } from "@/lib/query/create-query-client";

beforeEach(() => store.resetTaskStore());

describe("prefetchTaskList", () => {
  it("seeds the cache under the client's key with API-shaped data", async () => {
    const client = createQueryClient();
    await prefetchTaskList(client, DEFAULT_TASK_QUERY);

    const data = client.getQueryData(taskKeys.list(DEFAULT_TASK_QUERY));
    expect(taskListResponseSchema.safeParse(data).success).toBe(true);
  });

  it("caches each distinct query separately", async () => {
    const client = createQueryClient();
    const done = { ...DEFAULT_TASK_QUERY, status: "done" } as const;
    await prefetchTaskList(client, DEFAULT_TASK_QUERY);
    await prefetchTaskList(client, done);

    expect(client.getQueryCache().findAll({ queryKey: taskKeys.lists() })).toHaveLength(
      2,
    );
  });

  it("produces serialisable dehydrated state", async () => {
    const client = createQueryClient();
    await prefetchTaskList(client, DEFAULT_TASK_QUERY);

    const state = dehydrate(client);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
    expect(state.queries).toHaveLength(1);
  });

  it("does not throw and caches nothing when the data source fails", async () => {
    vi.spyOn(store, "listTasks").mockImplementation(() => {
      throw new Error("store unavailable");
    });
    const client = createQueryClient();

    await expect(prefetchTaskList(client, DEFAULT_TASK_QUERY)).resolves.toBeUndefined();
    expect(dehydrate(client).queries).toHaveLength(0); // failed queries are not sent to the client
  });

  it("uses isolated clients per request", async () => {
    const first = createQueryClient();
    const second = createQueryClient();
    await prefetchTaskList(first, DEFAULT_TASK_QUERY);

    expect(second.getQueryData(taskKeys.list(DEFAULT_TASK_QUERY))).toBeUndefined();
  });
});
