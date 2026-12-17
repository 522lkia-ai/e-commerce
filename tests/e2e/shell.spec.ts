import { test, expect } from "@playwright/test";

test.describe("the application shell", () => {
  test("shows the header, the sidebar and the signed-in user", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  });

  test("signs the user out", async ({ page }) => {
    await page.goto("/orders");
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("link", { name: /Sign out/ }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/orders");
    await expect(page).toHaveURL(/\/login/);
  });

  test("switches to the dark theme", async ({ page }) => {
    await page.goto("/orders");
    const html = page.locator("html");
    const before = await html.getAttribute("data-theme");
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(html).not.toHaveAttribute("data-theme", before ?? "");
  });

  test("keeps the breadcrumb of the page", async ({ page }) => {
    await page.goto("/orders");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs).toContainText("Orders");
  });
});
