const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { api, mockApi } = require("./mock-api");

const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "content-type": "application/json" };
const book = (id, slug, title, published_at) => ({
  id, slug, title, summary: `About ${title}.`, pages: 33, has_pdf: true, published_at, updated_at: published_at,
});
const books = [
  book(2, "the-speed-limit-is-memory", "The Speed Limit Is Memory", "2026-12-23T10:00:00Z"),
  book(1, "lead-flow", "Lead Flow: Durable n8n Workflows", "2026-12-14T10:00:00Z"),
];
const reply = (status, body = "{}") => (route) => route.fulfill({ status, headers, body: status === 204 ? "" : body });

async function open(page, path, endpoint, answer) {
  const sent = [];
  const box = { answer };
  await page.route(`${api}/**`, (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const { pathname } = new URL(request.url());
    if (pathname === "/api/books") return route.fulfill({ status: 200, headers, body: JSON.stringify(books) });
    if (pathname.endsWith("/cover")) return route.fulfill({ path: "tests/cover.jpg", contentType: "image/jpeg" });
    if (pathname === "/api/books/pdf") return route.fulfill({ body: "%PDF-", contentType: "application/pdf", headers: { "content-disposition": 'attachment; filename="lead-flow.pdf"' } });
    if (pathname !== endpoint) return route.abort();
    sent.push(request.postDataJSON());
    return box.answer(route);
  });
  await page.goto(path);
  return { sent, box };
}

const confirmed = JSON.stringify({ book: "lead-flow", title: "Lead Flow: Durable n8n Workflows" });
const form = (page, answer = reply(204)) => open(page, "/books.html", "/api/books/readers", answer);
const link = (page, answer = reply(200, confirmed), hash = "#1.2.abc") =>
  open(page, `/books/confirm.html${hash}`, "/api/books/readers/confirm", answer);
const cover = (page, title = "Lead Flow: Durable n8n Workflows") => page.getByRole("button", { name: `Get ${title}` });
const modal = (page) => page.getByRole("dialog");
async function pick(page, answer) {
  const opened = await form(page, answer);
  await cover(page).click();
  return opened;
}
const ask = (page) => page.getByRole("button", { name: "Email me the link" });
const confirm = (page) => page.getByRole("button", { name: "Confirm and download" });
const alert = (page) => page.locator("main").getByRole("alert");

test("the books page lists each book with its page count", async ({ page }) => {
  await form(page);
  await expect(page.locator("main article h2")).toHaveText(["The Speed Limit Is Memory", "Lead Flow: Durable n8n Workflows"]);
  await expect(page.locator("main article").first()).toContainText("33 pages");
  await expect(page.locator("main article").last()).toContainText("33 pages");
  await expect(page.locator("main")).toContainText("Select a cover to get the book by email.");
  await expect(page.getByLabel("Email")).toHaveCount(0);
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
});

test("each book shows its cover, small and without a layout shift", async ({ page }) => {
  await form(page);
  const covers = page.locator("main article img.book-cover");
  await expect(covers).toHaveCount(await page.locator("main article").count());
  for (const cover of await covers.all()) {
    await cover.scrollIntoViewIfNeeded();
    await expect.poll(() => cover.evaluate((img) => img.naturalWidth)).toBeGreaterThanOrEqual(192);
    const { ratio, natural, width } = await cover.evaluate((img) => ({
      ratio: img.getAttribute("width") / img.getAttribute("height"),
      natural: img.naturalWidth / img.naturalHeight,
      width: img.getBoundingClientRect().width,
    }));
    expect(Math.abs(ratio - natural)).toBeLessThan(0.02);
    expect(width).toBe(96);
  }
});

test("a cover opens a modal for that book, with the focus on the email", async ({ page }) => {
  await form(page);
  for (const { title } of books) {
    await cover(page, title).click();
    await expect(modal(page)).toHaveAccessibleName(title);
    await expect(modal(page)).toContainText("I will also email you when I publish a new book. You can unsubscribe at any time.");
    await expect(page.getByLabel("Email")).toBeFocused();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(modal(page)).toHaveCount(0);
  }
});

test("the keyboard opens and closes the modal, and the focus goes back to the cover", async ({ page }) => {
  await form(page);
  await cover(page).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Email").fill("reader@example.com");
  await page.keyboard.press("Escape");
  await expect(modal(page)).toHaveCount(0);
  await expect(cover(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Email")).toHaveValue("");
});

test("a click outside the modal closes it, and a click inside does not", async ({ page }) => {
  await pick(page);
  await modal(page).click({ position: { x: 8, y: 8 } });
  await expect(modal(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(modal(page)).toHaveCount(0);
});

test("the modal fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await pick(page);
  const { x, y, width, height } = await modal(page).boundingBox();
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(320);
  expect(y + height).toBeLessThanOrEqual(568);
});

test("a reader asks for a book and must check the inbox, with no download", async ({ page }) => {
  const { sent } = await pick(page);
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.getByLabel("Email").fill("reader@example.com");
  await ask(page).click();
  await expect(page.getByRole("status")).toHaveText("Check your inbox. I sent a link to reader@example.com. It works for 24 hours.");
  expect(sent).toEqual([{ email: "reader@example.com", book: "lead-flow" }]);
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
  expect(downloads).toBe(0);
});

test("the form needs an email", async ({ page }) => {
  const { sent } = await pick(page);
  await ask(page).click();
  await page.getByLabel("Email").fill("no-at-sign");
  await ask(page).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  expect(sent).toEqual([]);
  await expect(page.getByRole("status")).toBeEmpty();
});

test("an email that the API refuses shows an error on the field", async ({ page }) => {
  await pick(page, reply(400));
  await page.getByLabel("Email").fill("reader@gmial.con");
  await ask(page).click();
  await expect(alert(page)).toHaveText("Check the email address");
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Email").fill("reader@gmail.com");
  await expect(alert(page)).toHaveCount(0);
});

for (const [name, answer, message] of [
  ["is at its limit", reply(429), "There are too many requests now. Try again tomorrow."],
  ["cannot send the email", reply(502), "The email was not sent. Try again later."],
  ["is down", (route) => route.abort(), "The email was not sent. Try again later."],
]) {
  test(`the form shows a message when the API ${name}, and works again`, async ({ page }) => {
    const { box } = await pick(page, answer);
    await page.getByLabel("Email").fill("reader@example.com");
    await ask(page).click();
    await expect(alert(page)).toHaveText(message);
    await expect(page.getByLabel("Email")).not.toHaveAttribute("aria-invalid", "true");
    box.answer = reply(204);
    await ask(page).click();
    await expect(page.getByRole("status")).toContainText("Check your inbox.");
    await expect(alert(page)).toHaveCount(0);
  });
}

test("the confirm page sends nothing before the reader selects the button", async ({ page }) => {
  const { sent } = await link(page);
  await expect(confirm(page)).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(sent).toEqual([]);
});

test("the confirm page confirms the reader and downloads the book", async ({ page }) => {
  const { sent } = await link(page);
  const download = page.waitForEvent("download");
  await confirm(page).click();
  expect((await download).suggestedFilename()).toBe("lead-flow.pdf");
  expect(sent).toEqual([{ token: "1.2.abc" }]);
  await expect(page.getByRole("status")).toContainText("Thank you. The download of Lead Flow: Durable n8n Workflows started.");
  await expect(page.getByRole("status").getByRole("link")).toHaveAttribute("href", `${api}/api/books/pdf?token=1.2.abc`);
});

test("an old link and a link without a token send the reader back to the books", async ({ page }) => {
  for (const [answer, hash] of [
    [reply(400), "#1.2.abc"],
    [reply(400), ""],
  ]) {
    await page.goto("about:blank");
    await page.unrouteAll();
    await link(page, answer, hash);
    await confirm(page).click();
    await expect(alert(page)).toContainText("This link is not valid, or it is older than 24 hours.");
    await expect(alert(page).getByRole("link")).toHaveAttribute("href", "/books.html");
    await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
  }
});

test("the reader can try again when the API is down", async ({ page }) => {
  const { box } = await link(page, (route) => route.abort());
  await confirm(page).click();
  await expect(alert(page)).toHaveText("The confirmation did not work. Try again.");
  box.answer = reply(200, confirmed);
  const download = page.waitForEvent("download");
  await confirm(page).click();
  await download;
  await expect(alert(page)).toHaveCount(0);
});

test("the confirm page asks search engines to skip it, and the sitemap does not list it", async ({ page }) => {
  await link(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(readFileSync("public/sitemap.xml", "utf8")).not.toContain("confirm");
});

test("llms.txt lists the books page", () => {
  expect(readFileSync("public/llms.txt", "utf8")).toContain("https://devendram.com/books.html");
});

test("the home page and the books page show only published books, and draft books stay hidden", async ({ page }) => {
  await mockApi(page, [], [], [], [...books, book(3, "secret", "Secret draft", null)]);
  await page.goto("/books.html");
  await expect(page.locator("main article h2")).toHaveText(books.map(({ title }) => title));
  await expect(page.locator("main article img").first()).toHaveAttribute("src", `${api}/api/books/the-speed-limit-is-memory/cover?v=${Date.parse(books[0].updated_at)}`);
  await expect(page.getByRole("button", { name: /^Get / })).toHaveCount(2);
  await page.goto("/");
  const links = page.getByRole("region", { name: "Books" }).getByRole("link");
  await expect(links).toHaveText(books.map(({ title }) => title));
});

test("the books page shows a message and no cover when the API is down", async ({ page }) => {
  await page.route(`${api}/**`, (route) => route.abort());
  await page.goto("/books.html");
  await expect(page.locator("main")).toContainText("The books are not available now. Try again later.");
  await expect(page.getByRole("button", { name: /^Get / })).toHaveCount(0);
});
