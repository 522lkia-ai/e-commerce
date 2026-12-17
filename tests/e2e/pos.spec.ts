import { test, expect, type Page } from "@playwright/test";

/** The POS opens with a demo sale in the cart; every test starts from an empty one. */
const emptyCart = async (page: Page) => {
  await page.goto("/pos");
  await page.locator("#clear").click();
  await page.getByRole("button", { name: "Clear cart" }).click();
  await expect(page.locator("#pos-count")).toHaveText("0 items");
};

test.describe("the POS terminal", () => {
  test("adds a product to the sale and updates the total", async ({ page }) => {
    await emptyCart(page);
    const tile = page.locator(".pos-tile:not(.is-out)").first();
    await expect(tile).toBeVisible();
    await tile.click();
    await expect(page.locator("#pos-count")).toHaveText("1 item");
    await expect(page.locator("#s-total")).not.toHaveText("₹0");
  });

  test("takes a line out of the sale", async ({ page }) => {
    await emptyCart(page);
    await page.locator(".pos-tile:not(.is-out)").first().click();
    await expect(page.locator("#pos-count")).toHaveText("1 item");
    await page.getByRole("button", { name: /^Remove/ }).click();
    await expect(page.locator("#pos-count")).toHaveText("0 items");
  });

  test("charges the sale and shows the receipt", async ({ page }) => {
    await emptyCart(page);
    await page.locator(".pos-tile:not(.is-out)").first().click();
    await page.getByRole("button", { name: "Exact" }).click();
    await page.locator("#charge").click();
    await expect(page.getByText("Payment received")).toBeVisible();
    await expect(page.getByRole("button", { name: /New sale/ })).toBeVisible();
  });

  test("refuses to charge without the cash received", async ({ page }) => {
    await emptyCart(page);
    await page.locator(".pos-tile:not(.is-out)").first().click();
    await page.locator("#charge").click();
    await expect(page.getByText(/Cash received is less than the total/)).toBeVisible();
  });

  test("searches a product in the terminal", async ({ page }) => {
    await page.goto("/pos");
    await expect(page.locator(".pos-tile").first()).toBeVisible();
    const before = await page.locator(".pos-tile").count();
    await page.locator("#q").fill("zzzzzz");
    await expect.poll(async () => page.locator(".pos-tile").count(), { timeout: 8000 }).toBeLessThan(before);
  });
});
