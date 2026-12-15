import type { Page } from "@playwright/test";

import { expect, failJson, gotoTask, test } from "./fixtures";

/** Next.js also renders a `role="alert"` route announcer, so scope to the page content. */
const alerts = (page: Page) => page.getByRole("main").getByRole("alert");
const LIST_URL = /\/api\/tasks\?/;

test.describe("failure handling in a real browser", () => {
  test("optimistic status update shows immediately, then rolls back when the server fails", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    const select = page.getByRole("combobox", { name: `Status for ${task.title}` });
    await expect(select).toHaveValue("todo");

    // Hold the failing response so the optimistic state is observable.
    await page.route(`**/api/tasks/${task.id}`, async (route) => {
      if (route.request().method() !== "PATCH") return route.continue();
      await new Promise((resolve) => setTimeout(resolve, 700));
      return route.fulfill(failJson());
    });

    await select.selectOption("done");
    await expect(select).toHaveValue("done"); // optimistic: before any response
    await expect(alerts(page)).toContainText("The change was reverted.");
    await expect(select).toHaveValue("todo"); // rolled back

    // The server was never changed.
    const current = await page.request.get(`/api/tasks/${task.id}`);
    expect(((await current.json()) as { status: string }).status).toBe("todo");
  });

  test("a failed create keeps the dialog and the user's input", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    await page.route("**/api/tasks", (route) =>
      route.request().method() === "POST"
        ? route.fulfill(failJson("Storage is down."))
        : route.continue(),
    );

    await page.getByRole("button", { name: "New task" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New task" });
    await dialog.getByRole("textbox", { name: /Title/ }).fill("Will not be saved");
    await dialog.getByRole("button", { name: "Create task" }).click();

    await expect(dialog.getByRole("alert")).toContainText("Storage is down.");
    await expect(dialog.getByRole("textbox", { name: /Title/ })).toHaveValue(
      "Will not be saved",
    );
    await expect(dialog.getByRole("button", { name: "Create task" })).toBeEnabled();
  });

  test("server-side validation errors are mapped onto the form fields", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    await page.route("**/api/tasks", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            status: 422,
            contentType: "application/json",
            body: JSON.stringify({
              error: {
                code: "validation_error",
                message: "Invalid",
                fieldErrors: { title: "That title is reserved." },
              },
            }),
          })
        : route.continue(),
    );

    await page.getByRole("button", { name: "New task" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New task" });
    await dialog.getByRole("textbox", { name: /Title/ }).fill("Reserved name");
    await dialog.getByRole("button", { name: "Create task" }).click();

    await expect(dialog.getByText("That title is reserved.")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /Title/ })).toBeFocused();
  });

  test("a failed delete leaves the task and explains why", async ({ page, task }) => {
    await gotoTask(page, task.title);
    await page.route(`**/api/tasks/${task.id}`, (route) =>
      route.request().method() === "DELETE"
        ? route.fulfill(failJson("Cannot delete right now."))
        : route.continue(),
    );

    await page.getByRole("button", { name: `Delete ${task.title}` }).click();
    await page.getByRole("button", { name: "Delete task" }).click();

    const dialog = page.getByRole("dialog", { name: "Delete this task?" });
    await expect(dialog.getByRole("alert")).toContainText("Cannot delete right now.");
    await expect(dialog.getByRole("button", { name: "Delete task" })).toBeEnabled();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("rowheader", { name: task.title })).toBeVisible();
  });

  test("a failed list load shows an error with retry and recovers", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);

    let failing = true;
    await page.route(LIST_URL, (route) =>
      failing && route.request().method() === "GET"
        ? route.fulfill({ ...failJson(), status: 404 })
        : route.continue(),
    );

    // Trigger a refetch of the list by changing the page size.
    await page.getByLabel("Rows per page").selectOption("10");
    await expect(alerts(page)).toContainText("Tasks could not be loaded");

    failing = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("table", { name: "Tasks" })).toBeVisible();
    await expect(alerts(page)).toHaveCount(0);
  });

  test("a failed background refresh keeps the stale rows visible", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    await page.route(LIST_URL, (route) =>
      route.request().method() === "GET"
        ? route.fulfill({ ...failJson(), status: 404 })
        : route.continue(),
    );

    // The mutation succeeds, then its follow-up refetch of the list fails.
    await page
      .getByRole("combobox", { name: `Status for ${task.title}` })
      .selectOption("done");

    await expect(alerts(page)).toContainText("Could not refresh the list");
    await expect(page.getByRole("rowheader", { name: task.title })).toBeVisible(); // stale rows stay
  });

  test("a slow server shows the loading state", async ({ page, task }) => {
    await gotoTask(page, task.title);
    await page.route(LIST_URL, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });

    await page.getByLabel("Status", { exact: true }).selectOption("in_progress");
    await expect(page.locator("[aria-busy='true']").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
  });
});
