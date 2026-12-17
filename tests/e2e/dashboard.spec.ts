import { test, expect, type Page } from "@playwright/test";

const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
};

test.describe("the dashboards", () => {
  test("shows the overview without any console error", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("shows the classic dashboard", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await page.goto("/dashboard-classic");
    await expect(page).toHaveTitle(/Dashboard/);
    await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 60_000 });
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("opens the sales dashboard", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/sales-dashboard");
    await expect(page).toHaveTitle(/Sales/);
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
});
