const { test, expect } = require("@playwright/test");

test("robots.txt lets crawlers read the noindex tags and lists both sitemaps", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("User-agent: *\nAllow: /\n");
  expect(txt).not.toContain("Disallow");
  expect(txt).toContain("Sitemap: https://devendram.com/sitemap.xml");
  expect(txt).toContain("Sitemap: https://devendram.com/essays/sitemap.xml");
});

for (const path of ["/login.html", "/write.html", "/board.html", "/upload.html"]) {
  test(`${path} has a noindex tag in its HTML`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow"/>');
  });
}
