const { test, expect } = require("@playwright/test");

test("robots.txt hides owner pages and lists both sitemaps", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  for (const line of [
    "Disallow: /login.html",
    "Disallow: /write.html",
    "Disallow: /board.html",
    "Disallow: /upload.html",
    "Sitemap: https://devendram.com/sitemap.xml",
    "Sitemap: https://devendram.com/essays/sitemap.xml",
  ]) {
    expect(txt).toContain(line);
  }
});
