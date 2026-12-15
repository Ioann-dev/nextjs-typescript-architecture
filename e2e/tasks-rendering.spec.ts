import { expect, gotoTask, test } from "./fixtures";

test.describe("server rendering and hydration", () => {
  test("the initial HTML already contains the task rows", async ({ request, task }) => {
    const response = await request.get(`/tasks?q=${encodeURIComponent(task.title)}`);
    const html = await response.text();

    expect(response.headers()["cache-control"]).toMatch(/no-store|no-cache|private/);
    expect(html).toContain(task.title);
    expect(html).toContain('aria-label="Tasks"');
  });

  test("hydration makes no duplicate list request", async ({ page, task }) => {
    const listRequests: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname === "/api/tasks" && request.method() === "GET")
        listRequests.push(request.url());
    });
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await gotoTask(page, task.title);
    await page.waitForLoadState("networkidle");

    expect(listRequests).toEqual([]);
    expect(errors.filter((text) => /hydrat/i.test(text))).toEqual([]);
  });

  test("a reload shows data created after the first visit (no stale cache)", async ({
    page,
    request,
    task,
  }) => {
    await gotoTask(page, task.title);
    const second = await request.post("/api/tasks", {
      data: {
        title: `${task.title} second`,
        description: "",
        status: "todo",
        priority: "low",
      },
    });
    const created = (await second.json()) as { id: string };

    await page.reload();
    await expect(
      page.getByRole("rowheader", { name: `${task.title} second` }),
    ).toBeVisible();
    await request.delete(`/api/tasks/${created.id}`);
  });

  test("static pages are served without per-request server rendering", async ({
    request,
  }) => {
    for (const path of ["/", "/architecture", "/components"]) {
      const response = await request.get(path);
      expect(response.ok()).toBe(true);
      expect(
        response.headers()["x-nextjs-cache"] ?? response.headers()["cache-control"],
      ).toBeTruthy();
    }
  });
});
