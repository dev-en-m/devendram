const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { api, mockApi } = require("./mock-api");
const { pdfFile } = require("./pdf-file");

const book = (id, title, published) => ({
  id, slug: title.toLowerCase().replace(/ /g, "-"), title, summary: `About ${title}.`, pages: 33, has_pdf: true,
  published_at: published ? "2026-12-14T10:00:00Z" : null, updated_at: "2026-12-14T10:00:00Z",
});
const open = async (page, books = []) => {
  await mockApi(page, [], [], [], books);
  await page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
  await page.goto("/upload.html");
  await expect(page.getByRole("button", { name: "New book" })).toBeVisible();
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const status = (page) => page.locator("main").getByRole("status");
const item = (page, title) => page.locator("main li", { hasText: title });

test("a visitor sees only a log in link, and search engines skip the page", async ({ page }) => {
  await mockApi(page, [], [], [], [book(1, "Secret draft", false)]);
  await page.goto("/upload.html");
  await expect(page.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login.html?next=/upload.html");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.getByText("Secret draft")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(readFileSync("public/robots.txt", "utf8")).toContain("Disallow: /upload.html");
});

test("a stored token that the API refuses is dropped", async ({ page }) => {
  await mockApi(page, []);
  await page.addInitScript(() => localStorage.setItem("gems_token", "old"));
  await page.goto("/upload.html");
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("gems_token"))).toBeNull();
});

test("log in returns the owner to the upload page, and the header links to it", async ({ page }) => {
  await mockApi(page, []);
  await page.goto("/login.html?next=/upload.html");
  await page.getByLabel("Token").fill("e2e-token");
  await button(page, "Log in").click();
  await page.waitForURL("**/upload.html");
  const link = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Upload" });
  await expect(link).toHaveAttribute("aria-current", "page");
});

test("the owner selects a PDF, and the page fills the title, the page count, and the cover, then publishes", async ({ page }) => {
  await open(page);
  const files = [];
  page.on("request", (r) => /\/(pdf|cover)(\?|$)/.test(r.url()) && r.method() === "POST" && files.push(r));
  await button(page, "New book").click();
  const file = pdfFile();
  await page.getByLabel("PDF file").setInputFiles(file);
  await expect(page.getByLabel("Title")).toHaveValue("My PDF title");
  await expect(page.getByText("2 pages")).toBeVisible();
  const cover = page.getByRole("img", { name: "Cover" });
  expect(await cover.evaluate(async (img) => (await img.decode(), [img.naturalWidth, img.naturalHeight]))).toEqual([300, 480]);
  const green = await cover.evaluate((img) => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    context.drawImage(img, 0, 0);
    return [...context.getImageData(20, 20, 1, 1).data];
  });
  expect(green[1]).toBeGreaterThan(green[0] + 50);

  await page.getByLabel("Title").fill("Lead Flow: Durable");
  await page.getByLabel("Summary").fill("A guide.");
  await page.getByLabel("Slug").fill("lead-flow");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("Saved");
  await expect(item(page, "Lead Flow: Durable")).toContainText("Draft");
  await expect(page.getByLabel("Slug")).toHaveJSProperty("readOnly", true);
  expect(files.map((r) => [new URL(r.url()).pathname.split("/").pop(), r.headers()["content-type"]])).toEqual([["pdf", "application/pdf"], ["cover", "image/jpeg"]]);
  expect(files[0].url()).toContain("pages=2");
  expect(files[0].postDataBuffer().equals(file.buffer)).toBe(true);
  expect(files[1].postDataBuffer().subarray(0, 3).toString("hex")).toBe("ffd8ff");

  await button(page, "Publish").click();
  await expect(status(page)).toHaveText("Published");
  await expect(item(page, "Lead Flow: Durable")).toContainText(/Published [A-Z][a-z]+ \d{4}/);
  expect(files).toHaveLength(2);
  await button(page, "Unpublish").click();
  await expect(status(page)).toHaveText("Unpublished");
  await expect(item(page, "Lead Flow: Durable")).toContainText("Draft");
});

test("publish saves the changes first, and keeps a title that the owner wrote", async ({ page }) => {
  await open(page);
  await button(page, "New book").click();
  await page.getByLabel("Title").fill("Mine");
  await page.getByLabel("Summary").fill("Text.");
  await page.getByLabel("PDF file").setInputFiles(pdfFile());
  await expect(page.getByText("2 pages")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Mine");
  await button(page, "Publish").click();
  await expect(status(page)).toHaveText("Published");
  await expect(page.getByLabel("Slug")).toHaveValue("mine");
});

test("the owner changes a published book without a new PDF, then deletes it in two steps", async ({ page }) => {
  await open(page, [book(1, "First book", true), book(2, "Second book", false)]);
  let uploads = 0;
  page.on("request", (r) => /\/(pdf|cover)(\?|$)/.test(r.url()) && uploads++);
  await button(page, "First book").click();
  await expect(page.getByText("33 pages")).toBeVisible();
  await page.getByLabel("Title").fill("Better title");
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("Saved");
  await expect(item(page, "Better title")).toContainText("Published December 2026");
  expect(uploads).toBe(0);
  await button(page, "Delete").click();
  await expect(item(page, "Better title")).toBeVisible();
  await button(page, "Confirm delete").click();
  await expect(item(page, "Better title")).toHaveCount(0);
  await expect(page.getByLabel("Title")).toHaveCount(0);
  await expect(item(page, "Second book")).toBeVisible();
});

test("a new book does not keep the PDF of the book before it", async ({ page }) => {
  await open(page);
  await button(page, "New book").click();
  await page.getByLabel("PDF file").setInputFiles(pdfFile());
  await expect(page.getByText("2 pages")).toBeVisible();
  await button(page, "New book").click();
  await expect(page.getByText("2 pages")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Cover" })).toHaveCount(0);
  expect(await page.getByLabel("PDF file").evaluate((input) => input.files.length)).toBe(0);
});

test("clear messages for a bad file, a large file, a taken slug, and a book that is not ready", async ({ page }) => {
  await open(page, [book(1, "Taken", true)]);
  await button(page, "New book").click();
  await page.getByLabel("PDF file").setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("hello") });
  await expect(status(page)).toHaveText("The page cannot read this file. Select a PDF file.");
  await page.getByLabel("PDF file").setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(15 * 1024 * 1024 + 1) });
  await expect(status(page)).toHaveText("The PDF is larger than 15 MB.");
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("Check the title, the summary, and the slug.");
  await page.getByLabel("Title").fill("Taken");
  await page.getByLabel("Summary").fill("Text.");
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("That slug is taken.");
  await page.getByLabel("Slug").fill("free");
  await button(page, "Publish").click();
  await expect(status(page)).toHaveText("Select a PDF and write a summary first.");
});

test("a failed file upload keeps the draft, and Save tries the files again", async ({ page }) => {
  await open(page);
  let broken = true;
  await page.route(`${api}/api/books/*/pdf?*`, (route) => (broken && route.request().method() === "POST" ? route.abort() : route.fallback()));
  await button(page, "New book").click();
  await page.getByLabel("PDF file").setInputFiles(pdfFile("Retry"));
  await expect(page.getByLabel("Title")).toHaveValue("Retry");
  await page.getByLabel("Summary").fill("Text.");
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("Something went wrong. Try again.");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  broken = false;
  await button(page, "Save").click();
  await expect(status(page)).toHaveText("Saved");
  await expect(page.locator("main li")).toHaveCount(1);
});

test("the page changes the text in the slug field to a correct slug", async ({ page }) => {
  await open(page);
  await button(page, "New book").click();
  await page.getByLabel("PDF file").setInputFiles(pdfFile("Measure First"));
  await expect(page.getByLabel("Title")).toHaveValue("Measure First");
  await page.getByLabel("Summary").fill("Text.");
  await page.getByLabel("Slug").fill("Measure First");
  const sent = page.waitForRequest((r) => r.url() === `${api}/api/books` && r.method() === "POST");
  await button(page, "Publish").click();
  expect((await sent).postDataJSON().slug).toBe("measure-first");
  await expect(status(page)).toHaveText("Published");
  await expect(page.getByLabel("Slug")).toHaveValue("measure-first");
});
