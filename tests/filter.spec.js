const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const rows = () => [
  { id: 4, url: "https://example.com/x-two", title: "X two", is_public: false, source: "x", created_at: "2026-12-01T10:00:00Z" },
  { id: 3, url: "https://example.com/chrome-two", title: "Chrome two", is_public: false, source: "chrome", created_at: "2026-11-30T10:00:00Z" },
  { id: 2, url: "https://example.com/x-one", title: "X one", is_public: true, source: "x", created_at: "2026-11-29T10:00:00Z" },
  { id: 1, url: "https://example.com/chrome-one", title: "Chrome one", is_public: true, source: "chrome", created_at: "2026-11-28T10:00:00Z" },
];

const links = (page) => page.locator("[data-saved] li > a");

test("visitors do not see the filter", async ({ page }) => {
  await mockApi(page, rows());
  await page.goto("/gems.html");
  await expect(links(page)).toHaveText(["X one", "Chrome one"]);
  await expect(page.getByRole("group", { name: "Filter by source" })).toHaveCount(0);
});

test("the owner filters the list by source", async ({ page }) => {
  await mockApi(page, rows());
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
  await page.goto("/gems.html");
  const filter = page.getByRole("group", { name: "Filter by source" });
  await expect(links(page)).toHaveText(["X two", "Chrome two", "X one", "Chrome one"]);
  await expect(filter.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");

  await filter.getByRole("button", { name: "X", exact: true }).click();
  await expect(links(page)).toHaveText(["X two", "X one"]);
  await expect(filter.getByRole("button", { name: "X", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(filter.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");

  await filter.getByRole("button", { name: "Chrome" }).click();
  await expect(links(page)).toHaveText(["Chrome two", "Chrome one"]);

  await filter.getByRole("button", { name: "All" }).click();
  await expect(links(page)).toHaveText(["X two", "Chrome two", "X one", "Chrome one"]);
});

test("a filter with no matches shows a message and keeps the filter", async ({ page }) => {
  await mockApi(page, rows().filter((r) => r.source === "chrome"));
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
  await page.goto("/gems.html");
  const filter = page.getByRole("group", { name: "Filter by source" });
  await filter.getByRole("button", { name: "X", exact: true }).click();
  await expect(page.getByText("Nothing saved from X.")).toBeVisible();
  await expect(filter).toBeVisible();
});
