import { describe, expect, it } from "vitest";

import {
  taskInputSchema,
  taskListQuerySchema,
  taskPatchSchema,
} from "@/features/tasks/schemas";

describe("taskListQuerySchema", () => {
  it("applies defaults to an empty query", () => {
    expect(taskListQuerySchema.parse({})).toEqual({
      q: "",
      status: "all",
      sort: "createdAt",
      order: "desc",
      page: 1,
      pageSize: 5,
    });
  });

  it("coerces numeric strings from the URL", () => {
    expect(taskListQuerySchema.parse({ page: "3", pageSize: "10" })).toMatchObject({
      page: 3,
      pageSize: 10,
    });
  });

  it.each([
    { page: "0" },
    { page: "-2" },
    { page: "abc" },
    { page: "1.5" },
    { pageSize: "7" },
    { status: "archived" },
    { sort: "password" },
    { order: "sideways" },
  ])("falls back to defaults field by field for %j", (input) => {
    expect(taskListQuerySchema.parse(input)).toMatchObject({
      page: 1,
      pageSize: 5,
      status: "all",
      sort: "createdAt",
      order: "desc",
    });
  });

  it("keeps valid fields when others are invalid", () => {
    expect(
      taskListQuerySchema.parse({ q: " hello ", page: "x", status: "done" }),
    ).toMatchObject({ q: "hello", page: 1, status: "done" });
  });

  it("uses the first value of a repeated parameter", () => {
    expect(taskListQuerySchema.parse({ status: ["done", "todo"] }).status).toBe("done");
  });
});

describe("taskInputSchema", () => {
  const valid = { title: "Write docs", description: "", status: "todo", priority: "low" };

  it("accepts valid input and trims text", () => {
    expect(taskInputSchema.parse({ ...valid, title: "  Write docs  " }).title).toBe(
      "Write docs",
    );
  });

  it("rejects short and overlong titles", () => {
    expect(taskInputSchema.safeParse({ ...valid, title: "ab" }).success).toBe(false);
    expect(taskInputSchema.safeParse({ ...valid, title: "x".repeat(121) }).success).toBe(
      false,
    );
  });

  it("rejects unknown enum values", () => {
    expect(taskInputSchema.safeParse({ ...valid, status: "archived" }).success).toBe(
      false,
    );
  });
});

describe("taskPatchSchema", () => {
  it("accepts a partial update", () => {
    expect(taskPatchSchema.safeParse({ status: "done" }).success).toBe(true);
  });

  it("rejects an empty patch", () => {
    expect(taskPatchSchema.safeParse({}).success).toBe(false);
  });

  it("still validates the fields that are present", () => {
    expect(taskPatchSchema.safeParse({ title: "x" }).success).toBe(false);
  });
});
