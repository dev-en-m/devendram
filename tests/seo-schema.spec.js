const { test, expect } = require("@playwright/test");

test("og:image and twitter:image point to a small image", async ({ page, request }) => {
  await page.goto("/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const tw = await page.locator('meta[name="twitter:image"]').getAttribute("content");
  expect(tw).toBe(og);
  const res = await request.get(new URL(og).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/");
  expect((await res.body()).length).toBeLessThan(300000);
});

test("home page has Person JSON-LD", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw);
  expect(data["@context"]).toBe("https://schema.org");
  expect(data["@type"]).toBe("Person");
  expect(data.name).toBe("Devendra Mulewa");
  expect(data.url).toBe("https://devendram.com");
  expect(data.jobTitle).toBe("Software Engineer");
  expect(data.sameAs).toEqual([
    "https://x.com/Devendra5101",
    "https://linkedin.com/in/devendramulewa",
    "https://github.com/dev-en-m",
    "https://www.upwork.com/freelancers/~01f65a9370e897fcef?mp_source=share",
  ]);
});

test("other pages have no JSON-LD", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test("the profile picture is not published", async ({ request }) => {
  const response = await request.get("/images/devm.png");
  expect(response.status()).toBe(404);
});
