const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const owner = (page) => page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
const nav = (page) => page.getByRole("navigation", { name: "Main navigation" });
const sessionCalls = (page, method) => {
  const calls = [];
  page.on("request", (r) => r.url().endsWith("/api/session") && r.method() === method && calls.push(r));
  return calls;
};

test("a visitor sees no Write link in the header", async ({ page }) => {
  await mockApi(page, []);
  for (const path of ["/", "/gems.html", "/work.html"]) {
    await page.goto(path);
    await expect(nav(page).getByRole("link", { name: "Work" })).toBeVisible();
    await expect(nav(page).getByRole("link", { name: "Write" })).toHaveCount(0);
  }
});

test("the owner sees a Write link in the header on every page", async ({ page }) => {
  await mockApi(page, []);
  await owner(page);
  for (const path of ["/", "/work.html", "/things.html"]) {
    await page.goto(path);
    await expect(nav(page).getByRole("link", { name: "Write" })).toHaveAttribute("href", "/write.html");
  }
});

test("the Write link opens the write page and is marked as the current page", async ({ page }) => {
  await mockApi(page, []);
  await owner(page);
  await page.goto("/");
  await nav(page).getByRole("link", { name: "Write" }).click();
  await page.waitForURL("**/write.html");
  await expect(nav(page).getByRole("link", { name: "Write" })).toHaveAttribute("aria-current", "page");
});

test("the owner cookie is requested once per browser session, with the token", async ({ page }) => {
  await mockApi(page, []);
  await owner(page);
  const posts = sessionCalls(page, "POST");
  await page.goto("/");
  await expect(nav(page).getByRole("link", { name: "Write" })).toBeVisible();
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0].headers().authorization).toBe("Bearer e2e-token");
  await page.goto("/work.html");
  await expect(nav(page).getByRole("link", { name: "Write" })).toBeVisible();
  await page.waitForTimeout(300);
  expect(posts).toHaveLength(1);
});

test("a visitor never asks for the owner cookie", async ({ page }) => {
  await mockApi(page, []);
  const posts = sessionCalls(page, "POST");
  await page.goto("/");
  await page.waitForTimeout(300);
  expect(posts).toHaveLength(0);
});

test("logging in starts the session and shows the Write link", async ({ page }) => {
  await mockApi(page, []);
  const posts = sessionCalls(page, "POST");
  await page.goto("/login.html");
  await page.getByLabel("Token").fill("e2e-token");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/gems.html");
  await expect(nav(page).getByRole("link", { name: "Write" })).toBeVisible();
  expect(posts.length).toBeGreaterThanOrEqual(1);
});

test("logging out ends the session and hides the Write link at once", async ({ page }) => {
  await mockApi(page, [{ id: 1, url: "https://example.com/a", title: "A", is_public: true, source: "x", created_at: new Date().toISOString() }]);
  await owner(page);
  const deletes = sessionCalls(page, "DELETE");
  await page.goto("/gems.html");
  await expect(nav(page).getByRole("link", { name: "Write" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(nav(page).getByRole("link", { name: "Write" })).toHaveCount(0);
  await expect.poll(() => deletes.length).toBe(1);
});
