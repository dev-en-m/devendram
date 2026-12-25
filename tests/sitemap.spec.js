const { test, expect } = require("@playwright/test");

test("sitemap lists all pages, with valid lastmod dates except for essays", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/skills.html", "/books.html", "/essays"]) {
    expect(xml).toContain(`<loc>https://devendram.com${path}</loc>`);
  }
  const dates = [...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
  expect(dates).toHaveLength(6);
  for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("the essays entry has no lastmod when the API is not reachable at build time", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("<loc>https://devendram.com/essays</loc>\n    </url>");
});
