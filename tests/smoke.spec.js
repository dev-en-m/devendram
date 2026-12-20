const { test, expect } = require("@playwright/test");

const pages = ["/", "/work.html", "/gems.html", "/things.html", "/archive.html", "/write.html"];

for (const path of pages) {
  test.describe(path, () => {
    test("has one h1, no images, no button style", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("img")).toHaveCount(0);
      await expect(page.locator(".btn")).toHaveCount(0);
    });

    test("uses Inter for the interface and PT Serif for the text", async ({ page }) => {
      await page.goto(path);
      const font = (selector) =>
        page.evaluate((s) => getComputedStyle(document.querySelector(s)).fontFamily, selector);
      expect(await font("body")).toContain("Inter");
      expect(await font("main")).toContain("PT Serif");
    });

    test("shows the monogram link and the site name", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("link", { name: "Devendra Mulewa, home" })).toHaveText("DM");
      await expect(page.locator(".site-name")).toHaveText("Devendra Mulewa");
    });

    test("has no horizontal scroll on mobile", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
    });

    test("navigation links to every page", async ({ page }) => {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Main navigation" });
      for (const name of ["Work", "Gems", "Things"]) {
        await expect(nav.getByRole("link", { name })).toBeVisible();
      }
    });
  });
}

test("the work page shows its h1", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
});

test("the footer links to the essays on every page, and the header does not", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Essays" })).toHaveAttribute("href", "/essays");
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Essays" })).toHaveCount(0);
  }
});

test("nav marks the current page", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.getByRole("link", { name: "Work", exact: true })).toHaveAttribute("aria-current", "page");
});

test("dark color scheme changes the page background", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe("rgb(255, 255, 255)");
});

test("static files are served", async ({ request }) => {
  for (const file of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/favicon.ico"]) {
    expect((await request.get(file)).ok()).toBe(true);
  }
});
