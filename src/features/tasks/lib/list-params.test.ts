import { describe, expect, it } from "vitest";

import {
  applyListChange,
  hasActiveFilters,
  parseListParams,
  serializeListParams,
} from "@/features/tasks/lib/list-params";
import { DEFAULT_TASK_QUERY } from "@/features/tasks/schemas";

describe("list params", () => {
  it("parses URL parameters into a query", () => {
    const query = parseListParams(
      new URLSearchParams("q=docs&status=done&sort=title&order=asc&page=2&pageSize=10"),
    );
    expect(query).toEqual({
      q: "docs",
      status: "done",
      sort: "title",
      order: "asc",
      page: 2,
      pageSize: 10,
    });
  });

  it("tolerates garbage in the URL", () => {
    expect(parseListParams(new URLSearchParams("page=abc&status=zzz&unknown=1"))).toEqual(
      DEFAULT_TASK_QUERY,
    );
  });

  it("omits defaults when serialising so URLs stay canonical", () => {
    expect(serializeListParams(DEFAULT_TASK_QUERY)).toBe("");
    expect(serializeListParams({ ...DEFAULT_TASK_QUERY, status: "done", page: 3 })).toBe(
      "status=done&page=3",
    );
  });

  it("round-trips a query through the URL", () => {
    const query = {
      q: "a b&c",
      status: "todo",
      sort: "priority",
      order: "asc",
      page: 4,
      pageSize: 20,
    } as const;
    expect(parseListParams(new URLSearchParams(serializeListParams(query)))).toEqual(
      query,
    );
  });

  it("resets to page 1 when a filter changes but not when only the page changes", () => {
    const current = { ...DEFAULT_TASK_QUERY, page: 3 };
    expect(applyListChange(current, { status: "done" }).page).toBe(1);
    expect(applyListChange(current, { q: "x" }).page).toBe(1);
    expect(applyListChange(current, { page: 4 }).page).toBe(4);
  });

  it("detects active filters", () => {
    expect(hasActiveFilters(DEFAULT_TASK_QUERY)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_TASK_QUERY, q: "x" })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_TASK_QUERY, status: "done" })).toBe(true);
  });
});
