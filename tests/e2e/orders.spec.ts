import { test, expect } from "@playwright/test";

test.describe("the orders", () => {
  test("lists the orders with their status tabs", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("tablist", { name: "Filter by status" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^All/ })).toBeVisible();
    await expect(page.getByRole("row").first()).toBeVisible();
  });

  test("filters the orders with the search box", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("row").first()).toBeVisible();
    const rows = page.getByRole("row");
    const before = await rows.count();
    const id = (await rows.nth(1).innerText()).match(/ORD-\d+/)?.[0];
    expect(id).toBeTruthy();
    await page.locator("#q").fill(id ?? "");
    await expect.poll(async () => rows.count(), { timeout: 8000 }).toBeLessThan(before);
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test("accepts a new order", async ({ page }) => {
    await page.goto("/orders");
    await page.getByRole("tab", { name: /^New/ }).click();
    const accept = page.getByRole("button", { name: "Accept" }).first();
    await expect(accept).toBeVisible();
    await accept.click();
    await expect(page.getByText(/accepted/i).first()).toBeVisible();
  });

  test("opens the drawer of an order", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("row").first()).toBeVisible();
    await page.getByRole("button", { name: /^#ORD-/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("opens the full details of an order", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.getByRole("row").first()).toBeVisible();
    await page.getByRole("button", { name: /^#ORD-/ }).first().click();
    await page.getByRole("link", { name: "Full details" }).click();
    await expect(page).toHaveURL(/\/order-details/);
  });
});
