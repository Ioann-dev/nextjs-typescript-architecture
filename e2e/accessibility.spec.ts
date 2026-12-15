import { expect, test, type Page } from "@playwright/test";

import { findViolations } from "./axe";

const pages = ["/", "/architecture", "/components", "/tasks"] as const;
async function audit(page: Page) {
  const violations = await findViolations(page);
  // Failures print the rule, impact and offending selectors, not just a count.
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe audit (${scheme})`, () => {
    test.use({ colorScheme: scheme });

    for (const path of pages) {
      test(`${path} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await audit(page);
      });
    }

    test("/tasks create dialog has no violations", async ({ page }) => {
      await page.goto("/tasks");
      await page.getByRole("button", { name: "New task" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Create task" }).click(); // show error state too
      await audit(page);
    });

    test("/tasks empty state has no violations", async ({ page }) => {
      await page.goto("/tasks?q=zzzz-no-such-task");
      await expect(
        page.getByRole("heading", { name: "No matching tasks" }),
      ).toBeVisible();
      await audit(page);
    });

    test("/components overlays have no violations", async ({ page }) => {
      await page.goto("/components");
      await page.getByRole("button", { name: "Open dialog" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await audit(page);
    });
  });
}

test.describe("page structure", () => {
  for (const path of pages) {
    test(`${path} has one h1 and one main landmark`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
    });

    test(`${path} skip link appears on focus and moves focus to the content`, async ({
      page,
    }) => {
      await page.goto(path);
      const skip = page.getByRole("link", { name: "Skip to main content" });

      await skip.focus();
      await expect(skip).toBeInViewport(); // visible while focused
      await page.keyboard.press("Enter");
      await expect(page.locator("#main-content")).toBeFocused();
    });

    test(`${path} skip link is the first Tab stop`, async ({ page, browserName }) => {
      // macOS WebKit only Tabs to links when the user enables it (Option+Tab); the
      // Linux and Windows builds always do. Skip only where the platform behaves that way.
      test.skip(
        browserName === "webkit" && process.platform === "darwin",
        "WebKit on macOS does not Tab to links by default",
      );
      await page.goto(path);
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to main content" }),
      ).toBeFocused();
    });
  }
});
