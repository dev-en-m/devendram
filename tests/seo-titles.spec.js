const { test, expect } = require("@playwright/test");

const paths = ["/", "/work.html", "/gems.html", "/things.html", "/skills.html", "/books.html"];

test("titles and descriptions are sized and unique", async ({ page }) => {
  const titles = [];
  const descriptions = [];
  for (const path of paths) {
    await page.goto(path);
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(title.length, `${path} title: ${title}`).toBeGreaterThanOrEqual(50);
    expect(title.length, `${path} title: ${title}`).toBeLessThanOrEqual(60);
    expect(description.length, `${path} description: ${description}`).toBeGreaterThanOrEqual(150);
    expect(description.length, `${path} description: ${description}`).toBeLessThanOrEqual(160);
    expect(title).toContain("Devendra Mulewa");
    expect(title).toContain("Engineer");
    titles.push(title);
    descriptions.push(description);
  }
  expect(new Set(titles).size).toBe(paths.length);
  expect(new Set(descriptions).size).toBe(paths.length);
});

test("the home page links the essays RSS feed", async ({ page }) => {
  await page.goto("/");
  const link = page.locator('link[rel="alternate"][type="application/rss+xml"]');
  await expect(link).toHaveAttribute("href", /\/essays\/feed\.xml$/);
});
