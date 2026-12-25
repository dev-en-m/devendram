const { test, expect } = require("@playwright/test");

const sources = ["/analytics.js", "/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"];
const stub = (queue, name) => `window.${name} = window.${queue}[0][1]({ url: location.href });`;

test.beforeEach(async ({ page }) => {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: stub("vaq", "sentView") })
  );
  await page.route("**/_vercel/speed-insights/script.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: stub("siq", "sentVital") })
  );
});

for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/skills.html", "/books.html", "/books/confirm.html"]) {
  test(`${path} loads the filter before the two Vercel scripts`, async ({ page }) => {
    await page.goto(path);
    const found = await page.locator("script[defer]").evaluateAll((all) => all.map((s) => s.getAttribute("src")));
    expect(found).toEqual(sources);
  });
}

test("the confirm page does not send the reader token", async ({ page, baseURL }) => {
  await page.goto("/books/confirm.html#reader-token");
  const sent = await page.evaluate(() => [window.sentView, window.sentVital]);
  expect(sent).toEqual([{ url: `${baseURL}/books/confirm.html` }, { url: `${baseURL}/books/confirm.html` }]);
});

test("the visits of the logged in owner are not sent", async ({ page }) => {
  await page.route("http://api.test/**", (route) => route.fulfill({ json: [], headers: { "access-control-allow-origin": "*" } }));
  await page.addInitScript(() => localStorage.setItem("gems_token", "owner"));
  await page.goto("/");
  expect(await page.evaluate(() => [window.sentView, window.sentVital])).toEqual([null, null]);
});
