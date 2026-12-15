import { expect, gotoTask, rowFor, test, uniqueTitle } from "./fixtures";

test.describe("list state lives in the URL", () => {
  test("search, status filter, sort and pagination update the URL and survive reload", async ({
    page,
  }) => {
    await page.goto("/tasks");
    const table = page.getByRole("table", { name: "Tasks" });
    await expect(table).toBeVisible();

    // Pagination
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.reload();
    await expect(page.getByText(/Showing 6–10 of/)).toBeVisible();

    // Back navigation restores the previous state
    await page.goBack();
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();

    // Search (debounced) resets to page 1 and is reflected in the URL
    await page.getByRole("searchbox", { name: "Search" }).fill("accessibility");
    await expect(page).toHaveURL(/q=accessibility/);
    await expect(
      page.getByRole("rowheader", { name: /Review accessibility notes/ }),
    ).toBeVisible();

    // Filtering to a status with no match shows the empty state, then clears
    await page.getByLabel("Status", { exact: true }).selectOption("done");
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).not.toHaveURL(/q=|status=/);
    await expect(table).toBeVisible();

    // Sorting
    await page.getByLabel("Sort by").selectOption("title:asc");
    await expect(page).toHaveURL(/sort=title/);
    const firstTitle = page.getByRole("rowheader").first();
    await expect(firstTitle).toContainText(/^[A-Za-z0-9]/);
  });

  test("a shared URL reproduces the view", async ({ page }) => {
    await page.goto("/tasks?status=done&sort=title&order=asc&pageSize=10");
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("done");
    await expect(page.getByLabel("Sort by")).toHaveValue("title:asc");
    await expect(page.getByLabel("Rows per page")).toHaveValue("10");
    for (const select of await page
      .getByRole("combobox", { name: /^Status for/ })
      .all()) {
      await expect(select).toHaveValue("done");
    }
  });

  test("malformed URL parameters fall back to defaults instead of failing", async ({
    page,
  }) => {
    await page.goto("/tasks?page=banana&status=nope&pageSize=999");
    await expect(page.getByRole("table", { name: "Tasks" })).toBeVisible();
    await expect(page.getByLabel("Status", { exact: true })).toHaveValue("all");
  });
});

test.describe("create, edit and delete", () => {
  test("create with validation, keyboard only", async ({ page, request }) => {
    const title = uniqueTitle("create");
    await page.goto(`/tasks?q=${encodeURIComponent(title)}`);

    const opener = page.getByRole("button", { name: "New task" }).first();
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "New task" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /Title/ })).toBeFocused();

    await dialog.getByRole("button", { name: "Create task" }).click();
    await expect(dialog.getByText("Title must be at least 3 characters.")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /Title/ })).toBeFocused();

    await dialog.getByRole("textbox", { name: /Title/ }).fill(title);
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(page.getByText(`Task “${title}” was created.`)).toBeVisible();
    await expect(page.getByRole("rowheader", { name: title })).toBeVisible();
    await expect(opener).toBeFocused();

    const found = await request.get(`/api/tasks?q=${encodeURIComponent(title)}`);
    const body = (await found.json()) as { items: { id: string }[] };
    for (const item of body.items) await request.delete(`/api/tasks/${item.id}`);
  });

  test("Escape closes a dialog and returns focus to its opener", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    const edit = page.getByRole("button", { name: `Edit ${task.title}` });
    await edit.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Edit task" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(edit).toBeFocused();
  });

  test("edit saves and the row updates", async ({ page, task }) => {
    await gotoTask(page, task.title);
    await page.getByRole("button", { name: `Edit ${task.title}` }).click();

    const dialog = page.getByRole("dialog", { name: "Edit task" });
    await expect(dialog.getByRole("textbox", { name: /Title/ })).toHaveValue(task.title);
    await dialog.getByLabel("Priority").selectOption("high");
    await dialog.getByRole("button", { name: "Save changes" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(`Task “${task.title}” was updated.`)).toBeVisible();
    await expect(rowFor(page, task.title).getByText("High")).toBeVisible();
  });

  test("delete asks for confirmation and removes the row", async ({ page, task }) => {
    await gotoTask(page, task.title);
    await page.getByRole("button", { name: `Delete ${task.title}` }).click();

    const dialog = page.getByRole("dialog", { name: "Delete this task?" });
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(rowFor(page, task.title)).toBeVisible();

    await page.getByRole("button", { name: `Delete ${task.title}` }).click();
    await page.getByRole("button", { name: "Delete task" }).click();

    await expect(page.getByText(`Task “${task.title}” was deleted.`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(
      false,
    );
  });

  test("inline status change succeeds and is announced", async ({ page, task }) => {
    await gotoTask(page, task.title);
    const select = page.getByRole("combobox", { name: `Status for ${task.title}` });

    await select.selectOption("in_progress");

    await expect(page.getByText(`“${task.title}” moved to In progress.`)).toBeVisible();
    await expect(select).toHaveValue("in_progress");
  });
});
