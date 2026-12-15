import {
  expect,
  test as base,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

export interface TaskPayload {
  title: string;
  description?: string;
  status?: "todo" | "in_progress" | "done";
  priority?: "low" | "medium" | "high";
}

interface CreatedTask extends Required<TaskPayload> {
  id: string;
}

let counter = 0;
/** Unique per test run and process, so parallel tests never collide on the shared store. */
export const uniqueTitle = (label: string) =>
  `E2E ${label} ${Date.now().toString(36)}${(counter++).toString(36)}`;

export async function createTaskViaApi(
  request: APIRequestContext,
  payload: TaskPayload,
): Promise<CreatedTask> {
  const response = await request.post("/api/tasks", {
    data: { description: "", status: "todo", priority: "medium", ...payload },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as CreatedTask;
}

interface Fixtures {
  /** A task created through the API for this test only, removed afterwards. */
  task: CreatedTask;
}

export const test = base.extend<Fixtures>({
  // Playwright names this callback `use`; it is not a React hook, so it is called `provide`.
  task: async ({ request }, provide, testInfo) => {
    const task = await createTaskViaApi(request, {
      title: uniqueTitle(testInfo.title.slice(0, 20)),
    });
    await provide(task);
    await request.delete(`/api/tasks/${task.id}`); // ignore 404 when the test deleted it
  },
});

export { expect };

/** Opens /tasks scoped to one task through the search param, which is itself URL state. */
export async function gotoTask(page: Page, title: string) {
  await page.goto(`/tasks?q=${encodeURIComponent(title)}`);
  await expect(page.getByRole("table", { name: "Tasks" })).toBeVisible();
}

export const rowFor = (page: Page, title: string) =>
  page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: title }) });

export const failJson = (message = "Synthetic failure.") => ({
  status: 500,
  contentType: "application/json",
  body: JSON.stringify({ error: { code: "boom", message } }),
});
