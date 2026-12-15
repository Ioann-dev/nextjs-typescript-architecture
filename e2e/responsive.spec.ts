import { expect, test } from "@playwright/test";

const viewports = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 900 },
} as const;
const pages = ["/", "/architecture", "/components", "/tasks"] as const;

for (const [name, viewport] of Object.entries(viewports)) {
  for (const scheme of ["light", "dark"] as const) {
    test.describe(`${name} / ${scheme}`, () => {
      test.use({ viewport, colorScheme: scheme });

      for (const path of pages) {
        test(`${path} has no horizontal page overflow`, async ({ page }) => {
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          const overflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow).toBe(0);
        });
      }

      test("/tasks controls remain usable", async ({ page }) => {
        await page.goto("/tasks");
        await expect(
          page.getByRole("button", { name: "New task" }).first(),
        ).toBeVisible();
        await expect(page.getByRole("searchbox", { name: "Search" })).toBeVisible();
        await expect(
          page.getByRole("combobox", { name: /^Status for/ }).first(),
        ).toBeVisible();
      });
    });
  }
}
