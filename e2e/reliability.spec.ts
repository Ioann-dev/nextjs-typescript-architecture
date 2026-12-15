import type { Page } from "@playwright/test";

import { expect, gotoTask, test } from "./fixtures";

const pages = ["/", "/architecture", "/components", "/tasks"] as const;

test.describe("clean runtime", () => {
  for (const path of pages) {
    test(`${path} loads with no console errors, page errors or failed requests`, async ({
      page,
    }) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(`console: ${message.text()}`);
      });
      page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
      page.on("response", (response) => {
        if (response.status() >= 400)
          problems.push(`${response.status()} ${response.url()}`);
      });

      await page.goto(path);
      await page.waitForLoadState("networkidle");

      expect(problems).toEqual([]);
    });
  }

  test("an unknown route renders the not-found page, not a crash", async ({ page }) => {
    const response = await page.goto("/definitely-not-a-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});

test.describe("request efficiency", () => {
  const listRequests = (page: Page) => {
    const urls: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname === "/api/tasks" && request.method() === "GET")
        urls.push(url.search);
    });
    return urls;
  };

  test("a filter change makes exactly one list request", async ({ page, task }) => {
    await gotoTask(page, task.title);
    const urls = listRequests(page);

    await page.getByLabel("Status", { exact: true }).selectOption("done");
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    expect(urls).toHaveLength(1);
  });

  test("typing in search is debounced into a single request", async ({ page, task }) => {
    await gotoTask(page, task.title);
    const urls = listRequests(page);

    await page
      .getByRole("searchbox", { name: "Search" })
      .pressSequentially("zzzzzz", { delay: 40 });
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    expect(urls).toHaveLength(1);
  });

  test("returning to an already visited view is served from the cache", async ({
    page,
    task,
  }) => {
    await gotoTask(page, task.title);
    await page.getByLabel("Status", { exact: true }).selectOption("done");
    await expect(page.getByRole("heading", { name: "No matching tasks" })).toBeVisible();
    const urls = listRequests(page);

    await page.goBack(); // the original view, still fresh in the TanStack cache
    await expect(page.getByRole("rowheader", { name: task.title })).toBeVisible();
    await page.waitForLoadState("networkidle");

    expect(urls).toHaveLength(0);
  });
});
