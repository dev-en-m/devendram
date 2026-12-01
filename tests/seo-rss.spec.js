const { test, expect } = require("@playwright/test");

for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/archive.html"]) {
  test(`${path} links the RSS feed`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", "https://devendram.com/essays/feed.xml");
  });
}
