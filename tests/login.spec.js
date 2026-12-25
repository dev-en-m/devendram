const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

test("a wrong token marks the field invalid, links the error, and returns focus", async ({ page }) => {
  await mockApi(page, [], []);
  await page.goto("/login.html");
  const field = page.getByLabel("Token");
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await field.fill("wrong");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("#login-error")).toHaveAttribute("role", "alert");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAttribute("aria-describedby", "login-error");
  await expect(page.locator("#login-error")).toHaveText("Wrong token");
  await expect(field).toBeFocused();
});

test("typing again clears the invalid state", async ({ page }) => {
  await mockApi(page, [], []);
  await page.goto("/login.html");
  const field = page.getByLabel("Token");
  await field.fill("wrong");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await field.fill("w");
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#login-error")).toHaveCount(0);
});

test("the button is disabled while the token is checked", async ({ page }) => {
  await mockApi(page, [], []);
  await page.route("http://api.test/api/bookmarks*", async (route) => {
    await new Promise((r) => setTimeout(r, 500));
    await route.fallback();
  });
  await page.goto("/login.html");
  await page.getByLabel("Token").fill("e2e-token");
  const button = page.getByRole("button", { name: "Log in" });
  await button.click();
  await expect(button).toBeDisabled();
});

test("the token field and button have a 44 pixel hit area and a 4 pixel radius", async ({ page }) => {
  await mockApi(page, [], []);
  await page.goto("/login.html");
  await expect(page.getByLabel("Token")).toHaveCSS("min-height", "44px");
  await expect(page.getByLabel("Token")).toHaveCSS("border-top-left-radius", "4px");
  const button = page.getByRole("button", { name: "Log in" });
  await expect(button).toHaveCSS("min-height", "44px");
  await expect(button).toHaveCSS("border-top-left-radius", "4px");
});
