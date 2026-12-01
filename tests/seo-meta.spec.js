const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/archive.html"]) {
  test(`og:url equals canonical on ${path}`, async ({ page }) => {
    await mockApi(page, []);
    await page.goto(path);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical);
  });
}

test("login is noindex and has its own title", async ({ page }) => {
  await page.goto("/login.html");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page).toHaveTitle("Log in - Devendra Mulewa");
});
