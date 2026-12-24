const { test, expect } = require("@playwright/test");

const { api, mockApi: mock } = require("./mock-api");

function items() {
  return [
    { id: 3, url: "https://example.com/three", title: "Three", is_public: true, created_at: "2026-12-01T10:00:00Z" },
    { id: 2, url: "https://example.com/private", title: "Hidden", is_public: false, created_at: "2026-11-30T10:00:00Z" },
    { id: 1, url: "https://example.com/one", title: "One", is_public: true, created_at: "2026-11-29T10:00:00Z" },
  ];
}

const mockApi = (page) => mock(page, items());

test("visitors see only public saved items, newest first, under date headings", async ({ page }) => {
  await mockApi(page);
  await page.goto("/gems.html");
  await expect(page.locator("[data-saved] li a")).toHaveText(["Three", "One"]);
  await expect(page.locator("[data-saved] h3 time").first()).toHaveText("December 1, 2026");
  await expect(page.getByText("Hidden")).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("the owner logs in, sees private items, and changes them", async ({ page }) => {
  await mockApi(page);
  await page.goto("/login.html");
  await page.getByLabel("Token").fill("wrong");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("form [role=alert]")).toHaveText("Wrong token");
  await page.getByLabel("Token").fill("e2e-token");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/gems.html");
  const hidden = page.locator("li", { hasText: "Hidden" });
  await expect(hidden).toBeVisible();
  await hidden.getByRole("button", { name: "Make public" }).click();
  await expect(hidden.getByRole("button", { name: "Make private" })).toBeVisible();
  await hidden.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator("li", { hasText: "Hidden" })).toHaveCount(0);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
});

test("a stored token that the API refuses is dropped", async ({ page }) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("gems_token", "old"));
  await page.goto("/gems.html");
  await expect(page.locator("[data-saved] li a")).toHaveText(["Three", "One"]);
  expect(await page.evaluate(() => localStorage.getItem("gems_token"))).toBeNull();
});

test("the page still works when the API is down", async ({ page }) => {
  await page.route(`${api}/**`, (route) => route.abort());
  await page.goto("/gems.html");
  await expect(page.getByRole("link", { name: "Arpit Bhayani" })).toBeVisible();
  await expect(page.locator("[data-saved]")).toHaveCount(0);
});

test("the curated gems list still shows", async ({ page }) => {
  await mockApi(page);
  await page.goto("/gems.html");
  await expect(page.getByRole("link", { name: "Arpit Bhayani" })).toBeVisible();
});

const savedRows = () => [
  { id: 2, url: "https://example.com/two", title: "Two", is_public: true, source: "chrome", created_at: "2026-12-12T10:00:00Z" },
  { id: 1, url: "https://example.com/one", title: "One", is_public: false, source: "x", created_at: "2026-12-11T10:00:00Z" },
];

const asOwner = async (page) => {
  await mock(page, savedRows());
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
  await page.goto("/gems.html");
  await expect(page.locator("[data-saved] li")).toHaveCount(2);
};

test("the resources heading is visible and the list has bullets", async ({ page }) => {
  await mock(page, []);
  await page.goto("/gems.html");
  await expect(page.getByRole("heading", { name: "Resources" })).toBeVisible();
  const list = page.locator(".gems-section ul");
  await expect(list).toHaveCSS("list-style-type", "disc");
  await expect(list).toHaveCSS("padding-left", "24px");
});

test("the resources list does not link to the removed AutoManus channel", async ({ page }) => {
  await mock(page, []);
  await page.goto("/gems.html");
  await expect(page.locator(".gems-section li")).toHaveCount(7);
  await expect(page.locator('a[href*="AutoManus"]')).toHaveCount(0);
});

test("the day label is a 14 pixel muted line", async ({ page }) => {
  await mock(page, savedRows());
  await page.goto("/gems.html");
  const day = page.locator("[data-saved] h3").first();
  await expect(day).toHaveCSS("font-size", "14px");
  await expect(day).toHaveCSS("color", "rgb(106, 114, 130)");
});

test("the owner sees the filter on the heading row, with the active one in green", async ({ page }) => {
  await asOwner(page);
  const heading = await page.locator("#saved-heading").evaluate((el) => el.getBoundingClientRect().toJSON());
  const group = page.getByRole("group", { name: "Filter by source" });
  const box = await group.evaluate((el) => el.getBoundingClientRect().toJSON());
  expect(box.left).toBeGreaterThan(heading.right);
  expect(Math.abs(box.top - heading.top)).toBeLessThan(24);
  const all = group.getByRole("button", { name: "All" });
  await expect(all).toHaveCSS("color", "rgb(21, 128, 61)");
  await expect(all).toHaveCSS("text-decoration-line", "underline");
  const chrome = group.getByRole("button", { name: "Chrome" });
  await expect(chrome).toHaveCSS("color", "rgb(30, 41, 57)");
  await expect(chrome).toHaveCSS("text-decoration-line", "none");
});

test("the owner controls sit under each link with a 44 pixel hit area", async ({ page }) => {
  await asOwner(page);
  const item = page.locator("[data-saved] li").first();
  const link = await item.getByRole("link").evaluate((el) => el.getBoundingClientRect().toJSON());
  const share = item.getByRole("button", { name: "Share" });
  const box = await share.evaluate((el) => el.getBoundingClientRect().toJSON());
  expect(box.top).toBeGreaterThanOrEqual(link.bottom - 12);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await expect(share).toHaveCSS("color", "rgb(106, 114, 130)");
  await expect(share).toHaveCSS("font-size", "14px");
});
