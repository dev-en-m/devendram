const { test, expect } = require("@playwright/test");

const sheetText = async (page) => {
  await page.goto("/");
  const hrefs = await page.$$eval('link[rel="stylesheet"]', (links) => links.map((l) => l.href));
  const texts = await Promise.all(hrefs.map((h) => page.request.get(h).then((r) => r.text())));
  return texts.join("\n");
};

test("the stylesheet opts in to cross-document view transitions", async ({ page }) => {
  const css = await sheetText(page);
  expect(css).toMatch(/@view-transition\s*\{\s*navigation:\s*auto/);
});

test("the stylesheet turns view transitions off for reduced motion", async ({ page }) => {
  const css = await sheetText(page);
  expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*@view-transition\s*\{\s*navigation:\s*none/);
});
