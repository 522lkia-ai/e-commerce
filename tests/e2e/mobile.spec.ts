import { test, expect } from "@playwright/test";

test.describe("on a phone", () => {
  test("opens the menu and shows the navigation", async ({ page }) => {
    await page.goto("/orders");
    const menu = page.getByRole("button", { name: "Open menu" });
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  });

  test("closes the menu again", async ({ page }) => {
    await page.goto("/orders");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  });

  test("never scrolls sideways", async ({ page }) => {
    await page.goto("/orders");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("keeps the header usable", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Toggle theme" })).toBeVisible();
  });
});
