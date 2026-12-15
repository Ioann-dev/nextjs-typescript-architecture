import AxeBuilder from "@axe-core/playwright";

import { expect, test, type Page } from "@playwright/test";

const pages = ["/", "/architecture", "/components", "/tasks"] as const;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  // Failures print the rule, impact and offending selectors, not just a count.
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(" ")),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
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
      // WebKit on macOS skips links when tabbing unless the user enables it (Option+Tab).
      test.skip(
        browserName === "webkit",
        "Safari/WebKit does not Tab to links by default",
      );
      await page.goto(path);
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to main content" }),
      ).toBeFocused();
    });
  }
});
