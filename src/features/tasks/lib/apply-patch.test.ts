import { describe, expect, it } from "vitest";

import { applyTaskPatch } from "@/features/tasks/lib/apply-patch";
import type { Task } from "@/features/tasks/schemas";

const task: Task = {
  id: "task-1",
  title: "Original",
  description: "Notes",
  status: "todo",
  priority: "low",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("applyTaskPatch", () => {
  it("changes only the provided fields", () => {
    expect(applyTaskPatch(task, { status: "done" })).toEqual({ ...task, status: "done" });
  });

  it("never touches server-owned fields", () => {
    const patched = applyTaskPatch(task, { title: "New" });
    expect([patched.id, patched.createdAt, patched.updatedAt]).toEqual([
      task.id,
      task.createdAt,
      task.updatedAt,
    ]);
  });

  it("does not let an explicit undefined erase a value", () => {
    expect(applyTaskPatch(task, { title: undefined, description: "" })).toMatchObject({
      title: "Original",
      description: "", // an empty string is a real value and is applied
    });
  });

  it("returns a new object and leaves the input unchanged", () => {
    const patched = applyTaskPatch(task, { priority: "high" });
    expect(patched).not.toBe(task);
    expect(task.priority).toBe("low");
  });
});
