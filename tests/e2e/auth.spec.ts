import { test, expect } from "@playwright/test";

// these checks start from a signed out browser
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("authentication", () => {
  test("sends an anonymous visitor to the sign-in page", async ({ page }) => {
    await page.goto("/orders");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("refuses a wrong password", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#password", "not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/Incorrect email or password/)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("refuses an email that is not an email", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", "not-an-email");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });

  test("refuses an empty password", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#password", "");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter your password.")).toBeVisible();
  });

  test("signs the demo account in", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL((url) => !url.pathname.includes("/login"));
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
  });

  test("keeps the session between two pages", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL((url) => !url.pathname.includes("/login"));
    await page.goto("/orders");
    await expect(page).not.toHaveURL(/\/login/);
  });
});
