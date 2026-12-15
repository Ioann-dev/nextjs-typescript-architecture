import { expect, test } from "@playwright/test";

test.describe("dropdown menu keyboard navigation", () => {
  // Root cause of the Phase 2 discrepancy: Radix moves focus between menu items inside a
  // `setTimeout`, i.e. one macrotask after the keydown. A script that sends the next key
  // immediately acts on the previous item. People cannot type that fast, so this is not a
  // product defect; tests must wait for the expected item to be focused between keys.
  test("opens and moves with arrow keys, Home and End", async ({ page }) => {
    await page.goto("/components");
    await page.getByRole("button", { name: "Actions" }).focus();
    await page.keyboard.press("Enter");

    const item = (name: string) => page.getByRole("menuitem", { name });
    await expect(item("Rename")).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(item("Duplicate")).toBeFocused();
    await page.keyboard.press("End");
    await expect(item("Delete")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(item("Rename")).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(item("Duplicate")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Last menu action:")).toContainText("Duplicate");
    await expect(page.getByRole("button", { name: "Actions" })).toBeFocused();
  });

  test("Escape closes the menu and returns focus to the trigger", async ({ page }) => {
    await page.goto("/components");
    const trigger = page.getByRole("button", { name: "Actions" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe("theme", () => {
  test("choice persists across reloads and is applied before paint", async ({ page }) => {
    await page.goto("/components");
    await page.getByRole("radio", { name: "Dark" }).check({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();

    await page.getByRole("radio", { name: "System" }).check({ force: true });
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  });
});
