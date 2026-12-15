import { describe, expect, it } from "vitest";

import { queryTasks } from "@/features/tasks/lib/query-tasks";
import {
  DEFAULT_TASK_QUERY,
  type Task,
  type TaskListQuery,
} from "@/features/tasks/schemas";

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: `Task ${id}`,
    description: "",
    status: "todo",
    priority: "medium",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const query = (overrides: Partial<TaskListQuery> = {}): TaskListQuery => ({
  ...DEFAULT_TASK_QUERY,
  pageSize: 10,
  ...overrides,
});

const tasks = [
  task("a", {
    title: "Alpha report",
    description: "quarterly numbers",
    status: "done",
    priority: "low",
    createdAt: "2026-01-03T00:00:00.000Z",
  }),
  task("b", {
    title: "beta review",
    status: "in_progress",
    priority: "high",
    createdAt: "2026-01-02T00:00:00.000Z",
  }),
  task("c", {
    title: "Gamma",
    description: "Report draft",
    status: "todo",
    priority: "medium",
    createdAt: "2026-01-01T00:00:00.000Z",
  }),
];

const ids = (result: { items: Task[] }) => result.items.map((item) => item.id);

describe("queryTasks", () => {
  it("searches title and description case-insensitively", () => {
    expect(
      ids(queryTasks(tasks, query({ q: "REPORT", sort: "title", order: "asc" }))),
    ).toEqual(["a", "c"]);
  });

  it("filters by status", () => {
    expect(ids(queryTasks(tasks, query({ status: "in_progress" })))).toEqual(["b"]);
  });

  it("combines search and status", () => {
    expect(ids(queryTasks(tasks, query({ q: "report", status: "todo" })))).toEqual(["c"]);
  });

  it.each([
    ["title", "asc", ["a", "b", "c"]],
    ["title", "desc", ["c", "b", "a"]],
    ["priority", "desc", ["b", "c", "a"]],
    ["priority", "asc", ["a", "c", "b"]],
    ["status", "asc", ["c", "b", "a"]],
    ["createdAt", "desc", ["a", "b", "c"]],
    ["createdAt", "asc", ["c", "b", "a"]],
  ] as const)("sorts by %s %s", (sort, order, expected) => {
    expect(ids(queryTasks(tasks, query({ sort, order })))).toEqual(expected);
  });

  it("orders ties deterministically by id", () => {
    const same = [task("2"), task("1"), task("3")];
    expect(ids(queryTasks(same, query({ sort: "status" })))).toEqual(["1", "2", "3"]);
  });

  it("paginates and reports totals", () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      task(String(index).padStart(2, "0")),
    );
    const second = queryTasks(
      many,
      query({ pageSize: 5, page: 2, sort: "title", order: "asc" }),
    );

    expect(second).toMatchObject({ page: 2, pageSize: 5, total: 12, totalPages: 3 });
    expect(ids(second)).toEqual(["05", "06", "07", "08", "09"]);
  });

  it("clamps an out-of-range page to the last page", () => {
    const result = queryTasks(tasks, query({ pageSize: 2, page: 99 }));
    expect(result.page).toBe(2);
    expect(result.items).toHaveLength(1);
  });

  it("returns one empty page when nothing matches", () => {
    expect(queryTasks(tasks, query({ q: "nothing" }))).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
  });

  it("does not mutate its input", () => {
    const copy = [...tasks];
    queryTasks(tasks, query({ sort: "title", order: "desc" }));
    expect(tasks).toEqual(copy);
  });
});
