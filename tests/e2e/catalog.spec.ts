import { test, expect } from "@playwright/test";

test.describe("the product catalogue", () => {
  // the product page is the heaviest one of the app: it seeds the whole catalogue on the first load
  test.setTimeout(120_000);

  test("lists the products with their key figures", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByText("Total products")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("row").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Add product" }).first()).toBeVisible();
  });

  test("filters the products with the search box", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByRole("row").first()).toBeVisible();
    const rows = page.getByRole("row");
    const before = await rows.count();
    await page.getByRole("searchbox", { name: "Search products", exact: true }).fill("mouse");
    await expect.poll(async () => rows.count(), { timeout: 20_000 }).toBeLessThan(before);
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test("opens the form of a new product", async ({ page }) => {
    await page.goto("/products");
    await page.getByRole("link", { name: "Add product" }).first().click();
    await expect(page).toHaveURL(/\/add-product/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("opens a product in the quick view", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByRole("row").first()).toBeVisible();
    await page.getByRole("button", { name: /^Quick view/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});
