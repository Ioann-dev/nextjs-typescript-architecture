// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";

import { DELETE, GET as getOne, PATCH } from "@/app/api/tasks/[id]/route";
import { GET, POST } from "@/app/api/tasks/route";
import { MAX_TASKS, resetTaskStore } from "@/features/tasks/server/task-store";
import { taskListResponseSchema, taskSchema } from "@/features/tasks/schemas";

const base = "http://localhost/api/tasks";
const valid = {
  title: "Write docs",
  description: "Notes",
  status: "todo",
  priority: "high",
};

const send = (
  method: string,
  body?: unknown,
  headers: Record<string, string> = { "Content-Type": "application/json" },
) =>
  new Request(base, {
    method,
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const list = async (search = "") =>
  taskListResponseSchema.parse(await (await GET(new Request(`${base}${search}`))).json());
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const error = async (response: Response) =>
  (await response.json()) as {
    error: { code: string; fieldErrors?: Record<string, string> };
  };

beforeEach(() => resetTaskStore());

describe("GET /api/tasks", () => {
  it("returns the first page of seeded data with pagination metadata", async () => {
    const result = await list();
    expect(result).toMatchObject({ page: 1, pageSize: 5, total: 18, totalPages: 4 });
    expect(result.items).toHaveLength(5);
  });

  it("is never cached", async () => {
    expect((await GET(new Request(base))).headers.get("Cache-Control")).toBe("no-store");
  });

  it("searches, filters, sorts and paginates", async () => {
    expect((await list("?q=accessibility")).total).toBe(1);
    expect(
      (await list("?status=done")).items.every((task) => task.status === "done"),
    ).toBe(true);

    const titles = (await list("?sort=title&order=asc&pageSize=20")).items.map(
      (task) => task.title,
    );
    expect(titles).toEqual(
      [...titles].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
    );

    expect((await list("?page=2&pageSize=10")).items).toHaveLength(8);
  });

  it("ignores invalid parameters instead of failing", async () => {
    expect(await list("?page=banana&pageSize=999&status=nope&sort=secret")).toMatchObject(
      { page: 1, pageSize: 5, total: 18 },
    );
  });

  it("clamps a page beyond the end", async () => {
    expect((await list("?page=500")).page).toBe(4);
  });
});

describe("POST /api/tasks", () => {
  it("creates a task and makes it retrievable", async () => {
    const response = await POST(send("POST", valid));
    expect(response.status).toBe(201);

    const created = taskSchema.parse(await response.json());
    expect(created).toMatchObject(valid);
    expect((await list()).total).toBe(19);
    expect((await getOne(new Request(base), ctx(created.id))).status).toBe(200);
  });

  it("trims text before storing", async () => {
    const created = taskSchema.parse(
      await (await POST(send("POST", { ...valid, title: "  Padded title  " }))).json(),
    );
    expect(created.title).toBe("Padded title");
  });

  it("returns 422 with per-field messages for invalid data", async () => {
    const response = await POST(send("POST", { ...valid, title: "x", status: "bad" }));
    expect(response.status).toBe(422);

    const body = await error(response);
    expect(body.error.code).toBe("validation_error");
    expect(Object.keys(body.error.fieldErrors ?? {}).sort()).toEqual(["status", "title"]);
    expect((await list()).total).toBe(18);
  });

  it("rejects malformed JSON with 400", async () => {
    const response = await POST(send("POST", "{not json"));
    expect(response.status).toBe(400);
    expect((await error(response)).error.code).toBe("invalid_json");
  });

  it("rejects a non-JSON content type with 415", async () => {
    expect(
      (await POST(send("POST", "title=x", { "Content-Type": "text/plain" }))).status,
    ).toBe(415);
  });

  it("rejects an oversized body with 413", async () => {
    expect(
      (await POST(send("POST", { ...valid, description: "x".repeat(20_000) }))).status,
    ).toBe(413);
  });

  it("returns 409 once the demo store is full", async () => {
    for (let index = 0; index < MAX_TASKS - 18; index += 1) {
      expect((await POST(send("POST", valid))).status).toBe(201);
    }
    const response = await POST(send("POST", valid));
    expect(response.status).toBe(409);
    expect((await error(response)).error.code).toBe("limit_reached");
  });
});

describe("/api/tasks/[id]", () => {
  it("GET returns a task or 404", async () => {
    expect(
      taskSchema.parse(await (await getOne(new Request(base), ctx("task-001"))).json())
        .id,
    ).toBe("task-001");
    expect((await getOne(new Request(base), ctx("missing"))).status).toBe(404);
  });

  it("PATCH updates only the provided fields and bumps updatedAt", async () => {
    const before = taskSchema.parse(
      await (await getOne(new Request(base), ctx("task-003"))).json(),
    );
    const response = await PATCH(send("PATCH", { status: "done" }), ctx("task-003"));
    const after = taskSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(after).toMatchObject({
      status: "done",
      title: before.title,
      priority: before.priority,
      createdAt: before.createdAt,
    });
    expect(after.updatedAt > before.updatedAt).toBe(true);
  });

  it("PATCH validates input", async () => {
    expect((await PATCH(send("PATCH", {}), ctx("task-003"))).status).toBe(422);
    expect((await PATCH(send("PATCH", { title: "x" }), ctx("task-003"))).status).toBe(
      422,
    );
    expect((await PATCH(send("PATCH", { status: "nope" }), ctx("task-003"))).status).toBe(
      422,
    );
  });

  it("PATCH returns 404 for unknown or malformed ids", async () => {
    expect((await PATCH(send("PATCH", { status: "done" }), ctx("missing"))).status).toBe(
      404,
    );
    expect(
      (await PATCH(send("PATCH", { status: "done" }), ctx("../etc/passwd"))).status,
    ).toBe(404);
  });

  it("DELETE removes the task and then reports 404", async () => {
    const first = await DELETE(new Request(base, { method: "DELETE" }), ctx("task-002"));
    expect(first.status).toBe(204);
    expect(await first.text()).toBe("");
    expect((await list()).total).toBe(17);
    expect((await getOne(new Request(base), ctx("task-002"))).status).toBe(404);
    expect(
      (await DELETE(new Request(base, { method: "DELETE" }), ctx("task-002"))).status,
    ).toBe(404);
  });
});
