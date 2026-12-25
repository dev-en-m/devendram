const { test, expect } = require("@playwright/test");

const pages = ["/", "/work.html", "/gems.html", "/things.html", "/skills.html", "/books.html", "/books/confirm.html", "/write.html", "/upload.html"];

for (const path of pages) {
  test.describe(path, () => {
    test("has one h1, no images except book covers, no button style", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("img:not(.book-cover)")).toHaveCount(0);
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
      await expect(page.getByRole("link", { name: "DM, Devendra Mulewa, home", exact: true })).toHaveText("DM");
      await expect(page.locator(".site-name")).toHaveText("Devendra Mulewa");
    });

    test("asks the site for no missing files", async ({ page, baseURL }) => {
      const missing = [];
      page.on("response", (r) => {
        if (r.url().startsWith(baseURL) && !r.url().includes("/_vercel/") && r.status() === 404) missing.push(r.url());
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(missing).toEqual([]);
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
      for (const name of ["Home", "Work", "Gems", "Things", "Books", "Resume"]) {
        await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
      }
    });
  });
}

test("the work page shows its h1", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.getByRole("heading", { level: 1, name: "Work" })).toBeVisible();
});

test("the work page lists each role from the resume, without college or awards", async ({ page }) => {
  await page.goto("/work.html");
  for (const name of [
    "IC Lead Software Engineer, Independent",
    "Tech Lead, Emeelan Private Limited",
    "Lead Software Development Engineer, HPH Technology LLP",
    "Student Mentor, Microverse Inc.",
  ]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  for (const text of ["MachineCert", "Software Factory Platform", "Legal Document Suite", "DigiLocker"]) {
    await expect(page.locator("main")).toContainText(text);
  }
  await expect(page.locator("main")).not.toContainText(/GLS University|CYBER SHADEZ|lakh/);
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

test("the home page shows the site name as its visible h1", async ({ page }) => {
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1, name: "Devendra Mulewa" });
  await expect(h1).toBeVisible();
  await expect(h1).toHaveCSS("text-transform", "uppercase");
  await expect(page.locator("p.site-name")).toHaveCount(0);
});

test("other pages show the site name as a paragraph", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.locator("p.site-name")).toHaveText("Devendra Mulewa");
});

test("the layout uses the design widths on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const width = (selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().width);
  expect(await width("body")).toBe(1024);
  expect(await width("header")).toBe(200);
  const text = await page.locator("main p").first().evaluate((el) => el.getBoundingClientRect().width);
  expect(text).toBeLessThanOrEqual(624);
});

test("the page has the design top space on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("padding-top", "128px");
});

test("the menu starts with Home and ends with Resume", async ({ page }) => {
  await page.goto("/work.html");
  const links = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link");
  await expect(links).toHaveText(["Home", "Work", "Gems", "Things", "Books", "Resume"]);
  await expect(links.last()).toHaveAttribute("href", "https://drive.google.com/file/d/1UA_P0h3RzOFDW6-6Bz0_c33vS2OEr2xJ/view?usp=sharing");
  await expect(links.last()).toHaveAttribute("target", "_blank");
});

test("Home is the current page on the home page", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Work", exact: true })).not.toHaveAttribute("aria-current", "page");
});

test("the current page dot is 4 pixels", async ({ page }) => {
  await page.goto("/");
  const size = await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Home", exact: true })
    .evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      return [style.width, style.height];
    });
  expect(size).toEqual(["4px", "4px"]);
});

test("on a phone the monogram sits above a wrapping menu row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());
  const monogram = await box(page.locator(".monogram"));
  const links = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link");
  const first = await box(links.nth(0));
  const second = await box(links.nth(1));
  expect(first.top).toBeGreaterThanOrEqual(monogram.bottom);
  expect(second.top).toBe(first.top);
  await expect(page.locator("body")).toHaveCSS("padding-top", "48px");
  await expect(page.locator("body")).toHaveCSS("padding-left", "20px");
});

test("the phone layout starts below 760 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/");
  const columns = await page.locator("body").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(1);
  await page.setViewportSize({ width: 800, height: 900 });
  const wide = await page.locator("body").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(wide).toBe(2);
});

test("the footer shows the copyright without a rule", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("© Devendra Mulewa");
  await expect(footer).not.toContainText("2026");
  await expect(footer).toHaveCSS("border-top-width", "0px");
  await expect(footer).toHaveCSS("font-size", "14px");
});

test("the home page has five paragraphs in the serif face, 20 pixels apart", async ({ page }) => {
  await page.goto("/");
  const paragraphs = page.locator("main > p:not(.site-name)");
  await expect(paragraphs).toHaveCount(5);
  await expect(paragraphs.first()).toHaveCSS("font-family", /PT Serif/);
  await expect(paragraphs.first()).toHaveCSS("line-height", "28px");
  await expect(paragraphs.first()).toHaveCSS("margin-bottom", "20px");
});

test("things lists a linked title and a date in each row, newest first", async ({ page }) => {
  await page.goto("/things.html");
  const rows = page.locator("main article");
  await expect(rows).toHaveCount(7);
  await expect(rows.locator("h2")).toHaveText([
    "Group Chat Awards",
    "Tern",
    "Pulse",
    "Search Engine",
    "Lead Flow",
    "Deploy Kit",
    "Loop",
  ]);
  await expect(rows.locator("time")).toHaveCount(7);
  await expect(rows.locator("h2 a")).toHaveCount(7);
  await expect(page.getByRole("link", { name: "Loop", exact: true })).toHaveAttribute("href", "https://github.com/dev-en-m/loop");
  await expect(page.getByRole("link", { name: "Lead Flow", exact: true })).toHaveAttribute("href", "https://github.com/dev-en-m/durable-n8n-workflow");
  await expect(page.locator(".work-tags")).toHaveCount(0);
});

test("a things row puts the date on the right with a hairline between rows", async ({ page }) => {
  await page.goto("/things.html");
  const rows = page.locator("main article");
  await expect(rows.nth(0)).toHaveCSS("border-top-width", "0px");
  await expect(rows.nth(1)).toHaveCSS("border-top-width", "1px");
  await expect(rows.nth(1)).toHaveCSS("justify-content", "space-between");
  const title = await rows.nth(1).locator("h2").evaluate((el) => el.getBoundingClientRect().left);
  const date = await rows.nth(1).locator("time").evaluate((el) => el.getBoundingClientRect().left);
  expect(date).toBeGreaterThan(title);
});

test("work items have a 17 pixel title and a hairline between them", async ({ page }) => {
  await page.goto("/work.html");
  const items = page.locator(".work-item");
  await expect(items.first().locator("h2")).toHaveCSS("font-size", "17px");
  await expect(items.nth(0)).toHaveCSS("border-top-width", "0px");
  await expect(items.nth(1)).toHaveCSS("border-top-width", "1px");
  await expect(items.nth(1)).toHaveCSS("padding-top", "32px");
  await expect(items.first().locator(".work-points")).toBeVisible();
});

test("the archive page is gone and the work page does not link to it", async ({ page, request }) => {
  expect((await request.get("/archive.html")).status()).toBe(404);
  await page.goto("/work.html");
  await expect(page.locator('a[href*="archive"]')).toHaveCount(0);
});

test("a page title with no intro has 32 pixels under it", async ({ page }) => {
  await page.goto("/work.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("margin-bottom", "32px");
});

test("the monogram has enough contrast in light and dark", async ({ page }) => {
  await page.goto("/");
  const monogram = page.locator(".monogram");
  await expect(monogram).toHaveCSS("background-color", "rgb(21, 128, 61)");
  await expect(monogram).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(monogram).toHaveCSS("background-color", "rgb(74, 222, 128)");
  await expect(monogram).toHaveCSS("color", "rgb(16, 24, 40)");
});
