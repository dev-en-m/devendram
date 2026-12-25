const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

const rows = () => [
  { id: 4, url: "https://example.com/today-private", title: "Today private", is_public: false, source: "x", created_at: new Date().toISOString() },
  { id: 3, url: "https://example.com/today-public", title: "Today public", is_public: true, source: "chrome", created_at: new Date().toISOString() },
  { id: 2, url: "https://example.com/old-public", title: "Old public", is_public: true, source: "chrome", created_at: daysAgo(3) },
  { id: 1, url: "https://example.com/old-private", title: "Old private", is_public: false, source: "x", created_at: daysAgo(4) },
];

test("the landing page lists only today's public gems for a visitor", async ({ page }) => {
  await mockApi(page, rows());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
  await expect(page.locator("[data-saved] li a")).toHaveText(["Today public"]);
  await expect(page.getByRole("button")).toHaveCount(0);
  await expect(page.locator("[data-saved] h3")).toHaveCount(0);
});

test("the owner also sees today's private gems on the landing page", async ({ page }) => {
  await mockApi(page, rows());
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
  await page.goto("/");
  await expect(page.locator("[data-saved] li a")).toHaveText(["Today private", "Today public"]);
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("the landing page shows no Today section when nothing was saved today", async ({ page }) => {
  await mockApi(page, rows().slice(2));
  await page.goto("/");
  await expect(page.locator("main").getByRole("link", { name: "Paul Graham" })).toBeVisible();
  await expect(page.locator("[data-saved]")).toHaveCount(0);
});

test("the landing page still works when the API is down", async ({ page }) => {
  await page.route("http://api.test/**", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("main").getByRole("link", { name: "Paul Graham" })).toBeVisible();
  await expect(page.locator("[data-saved]")).toHaveCount(0);
});

test("the landing page links to the essays page, and the header menu does not", async ({ page }) => {
  await mockApi(page, []);
  await page.goto("/");
  await expect(page.locator("main").getByRole("link", { name: "essays" })).toHaveAttribute("href", "/essays");
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /essays/i })).toHaveCount(0);
});

test("the landing page thinks from first principles and has no Upwork link", async ({ page }) => {
  await mockApi(page, []);
  await page.goto("/");
  await expect(page.locator("main")).toContainText("I think from first principles.");
  await expect(page.locator("main").getByRole("link", { name: "Paul Graham" })).toHaveAttribute("href", "https://paulgraham.com/think.html");
  await expect(page.locator('a[href*="upwork.com"]')).toHaveCount(0);
});

test("the landing page lists the three newest books, with a link to the books page", async ({ page }) => {
  const books = ["Four", "Three", "Two", "One"].map((title, n) => ({
    id: 4 - n, slug: title.toLowerCase(), title, summary: "Text.", pages: 5, has_pdf: true,
    published_at: "2026-12-14T10:00:00Z", updated_at: "2026-12-14T10:00:00Z",
  }));
  await mockApi(page, [], [], [], books);
  await page.goto("/");
  const links = page.getByRole("region", { name: "Books" }).getByRole("link");
  await expect(links).toHaveText(["Four", "Three", "Two"]);
  for (const link of await links.all()) await expect(link).toHaveAttribute("href", "/books.html");
});

test("the landing page has no Books section when there is no book", async ({ page }) => {
  await mockApi(page, rows());
  await page.goto("/");
  await expect(page.locator("[data-saved] li a")).toHaveText(["Today public"]);
  await expect(page.getByRole("region", { name: "Books" })).toHaveCount(0);
});
