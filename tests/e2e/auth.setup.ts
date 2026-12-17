import { test as setup, expect } from "@playwright/test";

const DEMO = { email: "admin@dreamspos.com", password: "Admin@123" };
const AUTH_FILE = "tests/e2e/.auth/state.json";
const AUTH_FILE_DARK = "tests/e2e/.auth/state-dark.json";

/** Signs the demo account in once and saves the session for the other specs. */
setup("sign in with the demo account", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#email", DEMO.email);
  await page.fill("#password", DEMO.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((url) => !url.pathname.includes("/login"));
  await page.context().storageState({ path: AUTH_FILE });

  // a second session in the dark theme, used by the smoke run on a phone
  await page.evaluate(() => localStorage.setItem("pos-theme", "dark"));
  await page.context().storageState({ path: AUTH_FILE_DARK });
});
