const { test, expect } = require("@playwright/test");

const api = "http://api.test";
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE",
};

function items() {
  return [
    { id: 3, url: "https://example.com/three", title: "Three", is_public: true, created_at: "2026-12-01T10:00:00Z" },
    { id: 2, url: "https://example.com/private", title: "Hidden", is_public: false, created_at: "2026-11-30T10:00:00Z" },
    { id: 1, url: "https://example.com/one", title: "One", is_public: true, created_at: "2026-11-29T10:00:00Z" },
  ];
}

async function mockApi(page) {
  let rows = items();
  await page.route(`${api}/**`, async (route) => {
    const request = route.request();
    const headers = { ...cors, "content-type": "application/json" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const bearer = request.headers().authorization;
    if (bearer && bearer !== "Bearer e2e-token") return route.fulfill({ status: 401, headers, body: "{}" });
    const id = Number(new URL(request.url()).pathname.split("/")[3]);
    if (request.method() === "PATCH") {
      rows = rows.map((r) => (r.id === id ? { ...r, ...request.postDataJSON() } : r));
      return route.fulfill({ status: 200, headers, body: "{}" });
    }
    if (request.method() === "DELETE") {
      rows = rows.filter((r) => r.id !== id);
      return route.fulfill({ status: 204, headers });
    }
    const visible = bearer ? rows : rows.filter((r) => r.is_public);
    return route.fulfill({ status: 200, headers, body: JSON.stringify(visible) });
  });
}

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
