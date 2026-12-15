// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE, PATCH } from "@/app/api/tasks/[id]/route";
import { GET, POST } from "@/app/api/tasks/route";
import { taskListResponseSchema, taskSchema } from "@/features/tasks/schemas";
import * as store from "@/features/tasks/server/task-store";

const base = "http://localhost:3000/api/tasks";
const valid = {
  title: "Security check",
  description: "",
  status: "todo",
  priority: "low",
};
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request(base, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => store.resetTaskStore());

describe("cross-site request protection", () => {
  it.each([
    ["Sec-Fetch-Site: cross-site", { "Sec-Fetch-Site": "cross-site" }],
    ["Sec-Fetch-Site: same-site", { "Sec-Fetch-Site": "same-site" }],
    ["a foreign Origin", { Origin: "https://evil.example" }],
  ])("rejects a POST with %s", async (_label, headers) => {
    const response = await POST(post(valid, headers));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: "cross_origin" } });
    expect(
      store.listTasks({
        q: "Security check",
        status: "all",
        sort: "createdAt",
        order: "desc",
        page: 1,
        pageSize: 5,
      }).total,
    ).toBe(0);
  });

  it("protects PATCH and DELETE too", async () => {
    const headers = {
      "Sec-Fetch-Site": "cross-site",
      "Content-Type": "application/json",
    };
    const patch = await PATCH(
      new Request(`${base}/task-001`, {
        method: "PATCH",
        headers,
        body: '{"status":"done"}',
      }),
      ctx("task-003"),
    );
    const del = await DELETE(
      new Request(`${base}/task-003`, { method: "DELETE", headers }),
      ctx("task-003"),
    );

    expect([patch.status, del.status]).toEqual([403, 403]);
    expect(store.getTask("task-003")?.status).not.toBe("done");
  });

  it.each([
    ["same-origin Sec-Fetch-Site", { "Sec-Fetch-Site": "same-origin" }],
    ["a matching Origin", { Origin: "http://localhost:3000" }],
    ["no browser headers at all", {}],
  ])("allows a POST with %s", async (_label, headers) => {
    expect((await POST(post(valid, headers))).status).toBe(201);
  });

  it("does not block reads", async () => {
    const response = await GET(
      new Request(base, { headers: { "Sec-Fetch-Site": "cross-site" } }),
    );
    expect(response.status).toBe(200);
  });
});

describe("error handling does not leak internals", () => {
  it("returns a generic JSON 500 when the store throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(store, "createTask").mockImplementation(() => {
      throw new Error("connect ECONNREFUSED 10.0.0.5:5432 password=hunter2");
    });

    const response = await POST(post(valid));
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(response.headers.get("Content-Type")).toMatch(/application\/json/);
    expect(JSON.parse(text)).toEqual({
      error: { code: "internal_error", message: "An unexpected error occurred." },
    });
    expect(text).not.toMatch(/hunter2|ECONNREFUSED|10\.0\.0\.5/);
  });

  it("logs the real error server-side", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(store, "listTasks").mockImplementation(() => {
      throw new Error("boom");
    });
    await GET(new Request(base));
    expect(log).toHaveBeenCalled();
  });
});

describe("input handling", () => {
  it("rejects an oversized body from the declared Content-Length without reading it", async () => {
    const request = new Request(base, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": "5000000" },
      body: JSON.stringify(valid),
    });
    const text = vi.spyOn(request, "text");

    expect((await POST(request)).status).toBe(413);
    expect(text).not.toHaveBeenCalled();
  });

  it("ignores client-supplied server-owned fields (mass assignment)", async () => {
    const response = await POST(
      post({
        ...valid,
        id: "task-001",
        createdAt: "1999-01-01T00:00:00.000Z",
        updatedAt: "1999-01-01T00:00:00.000Z",
        isAdmin: true,
      }),
    );
    const created = taskSchema.parse(await response.json());

    expect(created.id).not.toBe("task-001");
    expect(created.createdAt.startsWith("1999")).toBe(false);
    expect(created).not.toHaveProperty("isAdmin");
    expect(store.getTask("task-001")?.title).not.toBe("Security check");
  });

  it("ignores prototype-pollution payloads", async () => {
    const raw =
      '{"title":"Polluter","description":"","status":"todo","priority":"low","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}';
    const response = await POST(
      new Request(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw,
      }),
    );

    expect(response.status).toBe(201);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(taskSchema.parse(await response.json())).not.toHaveProperty("polluted");
  });

  it("stores markup literally and returns it as JSON, never as HTML", async () => {
    const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    const response = await POST(post({ ...valid, title: payload }));

    expect(response.headers.get("Content-Type")).toMatch(/application\/json/);
    expect(taskSchema.parse(await response.json()).title).toBe(payload);
  });

  it("neutralises hostile search input", async () => {
    const response = await GET(
      new Request(`${base}?q=${encodeURIComponent("'; DROP TABLE tasks;--<script>")}`),
    );
    expect(taskListResponseSchema.parse(await response.json()).total).toBe(0);
  });

  it("caps the search term and page size so requests stay cheap", async () => {
    const response = await GET(
      new Request(`${base}?q=${"a".repeat(5000)}&pageSize=100000`),
    );
    const body = taskListResponseSchema.parse(await response.json());
    expect(body.pageSize).toBe(5);
    expect(body.total).toBe(18); // the oversized q fell back to the default (empty)
  });
});
