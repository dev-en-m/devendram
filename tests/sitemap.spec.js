const { test, expect } = require("@playwright/test");

test("sitemap lists all pages with valid lastmod dates", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/archive.html", "/essays"]) {
    expect(xml).toContain(`<loc>https://devendram.com${path}</loc>`);
  }
  const dates = [...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
  expect(dates).toHaveLength(6);
  for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
