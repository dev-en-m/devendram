const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");

const all = JSON.parse(readFileSync("vercel.json", "utf8")).headers.find((h) => h.source === "/(.*)").headers;
const header = (name) => all.find((h) => h.key === name)?.value;
const policy = () => header("Content-Security-Policy")?.replaceAll("https://api.devendram.com", "http://api.test");

const rows = [
  { id: 1, url: "https://example.com/one", title: "One", is_public: true, created_at: "2026-12-01T10:00:00Z" },
];

const uploaded = {
  id: 1, slug: "uploaded", title: "Uploaded", summary: "Text.", pages: 5, has_pdf: true,
  published_at: "2026-12-30T10:00:00Z", updated_at: "2026-12-30T10:00:00Z",
};

test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

async function withHeaders(page, violations) {
  page.on("console", (m) => /Content Security Policy|Content-Security-Policy|TrustedHTML|TrustedScript(?!URL)/.test(m.text()) && violations.push(m.text()));
  await page.route("http://api.test/**", (route) =>
    route.fulfill({
      status: 200,
      headers: { "access-control-allow-origin": "*", "content-type": "application/json" },
      body: JSON.stringify(rows),
    })
  );
  await page.route("http://api.test/api/books*", (route) =>
    route.fulfill({ json: [uploaded], headers: { "access-control-allow-origin": "*" } })
  );
  await page.route("http://api.test/api/books/*/cover*", (route) => route.fulfill({ path: "tests/cover.jpg", contentType: "image/jpeg" }));
  await page.route("http://localhost:*/**", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        "content-security-policy": policy(),
        "content-security-policy-report-only": header("Content-Security-Policy-Report-Only"),
        "x-content-type-options": header("X-Content-Type-Options"),
        "referrer-policy": header("Referrer-Policy"),
      },
    });
  });
}

test("vercel.json reports Trusted Types violations without blocking", () => {
  expect(header("Content-Security-Policy-Report-Only")).toBe("require-trusted-types-for 'script'");
});

test("vercel.json defines the security headers", () => {
  expect(policy()).toContain("default-src 'self'");
  expect(policy()).toContain("frame-ancestors 'none'");
  expect(header("X-Content-Type-Options")).toBe("nosniff");
  expect(header("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
});

for (const path of ["/", "/work.html", "/gems.html", "/things.html", "/skills.html", "/books.html", "/books/confirm.html", "/login.html", "/write.html", "/upload.html"]) {
  test(`${path} works under the policy with no violations`, async ({ page }) => {
    const violations = [];
    await withHeaders(page, violations);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);
    expect(violations).toEqual([]);
  });
}

test("the saved list still loads from the API under the policy", async ({ page }) => {
  const violations = [];
  await withHeaders(page, violations);
  await page.goto("/gems.html");
  await expect(page.locator("[data-saved] li a")).toHaveText(["One"]);
  await page.waitForTimeout(300);
  expect(violations).toEqual([]);
});

test("the cover of an uploaded book loads from the API under the policy", async ({ page }) => {
  const violations = [];
  await withHeaders(page, violations);
  await page.goto("/books.html");
  const cover = page.locator("main article", { hasText: "Uploaded" }).locator("img");
  await expect.poll(() => cover.evaluate((img) => img.naturalWidth)).toBe(300);
  expect(violations).toEqual([]);
});

test("the policy blocks a request to another host", async ({ page }) => {
  const violations = [];
  await withHeaders(page, violations);
  await page.goto("/gems.html");
  const result = await page.evaluate(() => fetch("https://evil.test/steal").then(() => "sent", () => "blocked"));
  expect(result).toBe("blocked");
  expect(violations.join(" ")).toContain("connect-src");
});

test("the policy blocks a script from another host", async ({ page }) => {
  const violations = [];
  await withHeaders(page, violations);
  await page.goto("/gems.html");
  const result = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "https://evil.test/x.js";
        s.onerror = () => resolve("blocked");
        s.onload = () => resolve("loaded");
        document.head.append(s);
      })
  );
  expect(result).toBe("blocked");
  await page.waitForTimeout(300);
  expect(violations.join(" ")).toContain("script-src");
});
