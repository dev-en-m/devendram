const { test, expect } = require("@playwright/test");

test("og:image and twitter:image point to a small image", async ({ page, request }) => {
  await page.goto("/");
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  const tw = await page.locator('meta[name="twitter:image"]').getAttribute("content");
  expect(tw).toBe(og);
  const res = await request.get(new URL(og).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/");
  expect((await res.body()).length).toBeLessThan(300000);
});

test("social tags give an image alt, a creator, and a type per page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /Devendra Mulewa/);
  await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute("content", /Devendra Mulewa/);
  await expect(page.locator('meta[name="twitter:creator"]')).toHaveAttribute("content", "@Devendra5101");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "profile");
  await page.goto("/work.html");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
});

test("home page has Person and WebSite JSON-LD", async ({ page }) => {
  await page.goto("/");
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw);
  expect(data["@context"]).toBe("https://schema.org");
  const person = data["@graph"].find((node) => node["@type"] === "Person");
  expect(person["@id"]).toBe("https://devendram.com/#person");
  expect(person.name).toBe("Devendra Mulewa");
  expect(person.url).toBe("https://devendram.com");
  expect(person.jobTitle).toBe("Software Engineer");
  expect(person.description).toContain("software engineer in India");
  expect(person.knowsAbout).toEqual(["Software systems", "Developer tools", "AI products"]);
  expect(person.sameAs).toEqual([
    "https://x.com/Devendra5101",
    "https://linkedin.com/in/devendramulewa",
    "https://github.com/dev-en-m",
  ]);
  const site = data["@graph"].find((node) => node["@type"] === "WebSite");
  expect(site.url).toBe("https://devendram.com");
  expect(site.name).toBe("Devendra Mulewa");
  expect(site.inLanguage).toBe("en");
  expect(site.publisher).toEqual({ "@id": "https://devendram.com/#person" });
});

for (const [path, name] of [
  ["/work.html", "Work"],
  ["/things.html", "Things"],
  ["/skills.html", "Skills"],
]) {
  test(`${path} has an ItemList that matches its headings`, async ({ page }) => {
    await page.goto(path);
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    const titles = (await page.locator("h2").allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(data["@type"]).toBe("ItemList");
    expect(data.name).toBe(name);
    expect(data.url).toBe(`https://devendram.com${path}`);
    expect(data.numberOfItems).toBe(titles.length);
    expect(data.itemListElement.map((item) => item.name)).toEqual(titles);
    const urls = data.itemListElement.filter((item) => item.url).map((item) => item.url);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) await expect(page.locator(`a[href="${url.replace("https://devendram.com", "")}"]`).first()).toBeAttached();
  });
}

test("the gems page has no JSON-LD", async ({ page }) => {
  await page.goto("/gems.html");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
});

test("the profile picture is not published", async ({ request }) => {
  const response = await request.get("/images/devm.png");
  expect(response.status()).toBe(404);
});

test("the old portrait share image is not published", async ({ request }) => {
  const response = await request.get("/images/og.jpg");
  expect(response.status()).toBe(404);
});
