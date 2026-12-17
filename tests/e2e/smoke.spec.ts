import { test, expect } from "@playwright/test";
import { all_routes, pageTitles, type RouteKey } from "../../src/routes/all_routes";

/** Every route of the app, taken from the route map itself so a new page is covered as soon as it is added. */
const routes = Object.keys(all_routes) as RouteKey[];

test.describe("every route of the app", () => {
  test.beforeEach(() => {
    test.slow();
  });

  for (const key of routes) {
    test(`${key} (${all_routes[key]})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(String(e)));

      const response = await page.goto(all_routes[key]);
      expect(response?.status() ?? 200).toBeLessThan(400);

      // the app really rendered something
      await page.waitForFunction(
        () => {
          const root = document.querySelector("#root");
          return !!root && root.childElementCount > 0 && (root.textContent ?? "").trim().length > 0;
        },
        null,
        { timeout: 60_000 },
      );

      // the page is the one we asked for, not the 404 (a detail page completes the title with its record name)
      const title = new RegExp(pageTitles[key].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      await expect(page).toHaveTitle(title);
      await expect(page.getByText("This page does not exist.")).toHaveCount(0);

      // the dark theme is applied when the run asks for it
      if (test.info().project.name === "smoke-mobile") {
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      }

      // nothing scrolls sideways
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);

      // no error in the console
      expect(errors).toEqual([]);
    });
  }
});
