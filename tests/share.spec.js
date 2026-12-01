const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const rows = () => [
  { id: 2, url: "https://example.com/two", title: "Two", is_public: true, source: "x", created_at: "2026-12-01T10:00:00Z", share_id: null, share_expires_at: null },
  { id: 1, url: "https://example.com/one", title: "One", is_public: false, source: "chrome", created_at: "2026-11-30T10:00:00Z", share_id: null, share_expires_at: null },
];

test.beforeEach(async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockApi(page, rows());
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
});

test("the owner shares a private gem, copies the link, and stops sharing", async ({ page }) => {
  await page.goto("/gems.html");
  const item = page.locator("li", { hasText: "One" });
  await item.getByRole("button", { name: "Share" }).click();
  await expect(item.getByText("Link copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("http://localhost:4173/gems/abcDEF123456");
  await expect(item.getByRole("button", { name: "Copy link" })).toBeVisible();
  await expect(item.getByText("Expires in 7 days")).toBeVisible();
  await expect(item.getByRole("button", { name: "Stop sharing" })).toBeVisible();

  await page.evaluate(() => navigator.clipboard.writeText("x"));
  await item.getByRole("button", { name: "Copy link" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("http://localhost:4173/gems/abcDEF123456");

  await item.getByRole("button", { name: "Stop sharing" }).click();
  await expect(item.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(item.getByRole("button", { name: "Copy link" })).toHaveCount(0);
});

test("only one gem changes when the owner shares it", async ({ page }) => {
  await page.goto("/gems.html");
  await page.locator("li", { hasText: "One" }).getByRole("button", { name: "Share" }).click();
  await expect(page.locator("li", { hasText: "Two" }).getByRole("button", { name: "Share" })).toBeVisible();
});

test("the landing page has no share buttons", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0);
});
