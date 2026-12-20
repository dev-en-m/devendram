const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const owner = (page) => page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
const essay = (id, title, body, published) => ({
  id, slug: title.toLowerCase().replace(/ /g, "-"), title, body,
  published_at: published ? "2026-11-05T10:00:00Z" : null,
  created_at: "2026-11-01T10:00:00Z", updated_at: "2026-11-01T10:00:00Z",
});

test("a visitor sees only a log in link, no editor, and the page asks search engines to skip it", async ({ page }) => {
  await mockApi(page, [], [essay(1, "Secret draft", "x", false)]);
  await page.goto("/write.html");
  const link = page.getByRole("link", { name: "Log in" });
  await expect(link).toHaveAttribute("href", "/login.html?next=/write.html");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByText("Secret draft")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("a stored token that the API refuses is dropped", async ({ page }) => {
  await mockApi(page, [], []);
  await page.addInitScript(() => localStorage.setItem("gems_token", "old"));
  await page.goto("/write.html");
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("gems_token"))).toBeNull();
});

test("the owner writes, saves, publishes, unpublishes, and deletes an essay", async ({ page }) => {
  await mockApi(page, [], []);
  await owner(page);
  await page.goto("/write.html");
  await page.getByRole("button", { name: "New essay" }).click();
  await page.getByLabel("Title").fill("My first essay");
  await page.getByLabel("Text").fill("Hello.\n\nSecond paragraph.");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  const item = page.locator("li", { hasText: "My first essay" });
  await expect(item.getByText("Draft")).toBeVisible();
  await expect(page.getByLabel("Slug")).toHaveValue("my-first-essay");

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published", { exact: true })).toBeVisible();
  await expect(item.getByText(/Published [A-Z][a-z]+ \d{4}/)).toBeVisible();
  await expect(item.getByRole("link", { name: "View" })).toHaveAttribute("href", "/essays/my-first-essay");

  await page.getByRole("button", { name: "Unpublish", exact: true }).click();
  await expect(item.getByText("Draft")).toBeVisible();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator("li", { hasText: "My first essay" })).toBeVisible();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.locator("li", { hasText: "My first essay" })).toHaveCount(0);
  await expect(page.getByLabel("Title")).toHaveCount(0);
});

test("publish saves unsaved changes first", async ({ page }) => {
  await mockApi(page, [], []);
  await owner(page);
  await page.goto("/write.html");
  await page.getByRole("button", { name: "New essay" }).click();
  await page.getByLabel("Title").fill("Quick one");
  await page.getByLabel("Text").fill("Text");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator("li", { hasText: "Quick one" }).getByText(/Published [A-Z]/)).toBeVisible();
});

test("Control+S saves", async ({ page }) => {
  await mockApi(page, [], []);
  await owner(page);
  await page.goto("/write.html");
  await page.getByRole("button", { name: "New essay" }).click();
  await page.getByLabel("Title").fill("Keyboard");
  await page.getByLabel("Text").fill("x");
  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.locator("li", { hasText: "Keyboard" })).toBeVisible();
});

test("the owner opens a saved essay to edit it", async ({ page }) => {
  await mockApi(page, [], [essay(1, "Old essay", "Old text", true), essay(2, "Newer draft", "Draft text", false)]);
  await owner(page);
  await page.goto("/write.html");
  await page.locator("li", { hasText: "Old essay" }).getByRole("button", { name: "Old essay" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Old essay");
  await expect(page.getByLabel("Text")).toHaveValue("Old text");
  await page.getByLabel("Text").fill("Changed text");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.locator("li", { hasText: "Newer draft" }).getByRole("button", { name: "Newer draft" }).click();
  await expect(page.getByLabel("Text")).toHaveValue("Draft text");
});

test("shows clear messages for a slug that is taken and for an essay without text", async ({ page }) => {
  await mockApi(page, [], [essay(1, "Taken one", "x", false)]);
  await owner(page);
  await page.goto("/write.html");
  await page.getByRole("button", { name: "New essay" }).click();
  await page.getByLabel("Title").fill("Another");
  await page.getByLabel("Slug").fill("taken-one");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("That slug is taken.")).toBeVisible();

  await page.getByLabel("Slug").fill("another");
  await page.getByLabel("Text").fill("  ");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Write some text first.")).toBeVisible();
});

test("login sends the owner back to the write page, and ignores other targets", async ({ page }) => {
  await mockApi(page, [], []);
  await page.goto("/login.html?next=/write.html");
  await page.getByLabel("Token").fill("e2e-token");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/write.html");

  await page.evaluate(() => localStorage.clear());
  await page.goto("/login.html?next=https://evil.test");
  await page.getByLabel("Token").fill("e2e-token");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/gems.html");
});

test("New essay is an outlined 44 pixel button", async ({ page }) => {
  await mockApi(page, [], []);
  await owner(page);
  await page.goto("/write.html");
  const button = page.getByRole("button", { name: "New essay" });
  await expect(button).toHaveCSS("min-height", "44px");
  await expect(button).toHaveCSS("border-top-width", "1px");
  await expect(button).toHaveCSS("border-top-left-radius", "4px");
  await expect(button).toHaveCSS("font-size", "14px");
});
