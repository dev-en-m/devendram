const { test, expect } = require("@playwright/test");

test("404 page has exactly one title", async ({ page }) => {
  await page.goto("/404.html");
  await expect(page.locator("title")).toHaveCount(1);
  await expect(page).toHaveTitle(/Page not found/);
});
