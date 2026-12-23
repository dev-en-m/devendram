const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { api, mockApi } = require("./mock-api");

const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "content-type": "application/json" };
const reply = (status, body = "{}") => (route) => route.fulfill({ status, headers, body: status === 204 ? "" : body });

async function open(page, path, endpoint, answer) {
  const sent = [];
  const box = { answer };
  await page.route(`${api}/**`, (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (new URL(request.url()).pathname !== endpoint) return route.abort();
    sent.push(request.postDataJSON());
    return box.answer(route);
  });
  await page.goto(path);
  return { sent, box };
}

const form = (page, answer = reply(204)) => open(page, "/books.html", "/api/books/readers", answer);
const link = (page, answer = reply(200, '{"book":"lead-flow"}'), hash = "#1.2.abc") =>
  open(page, `/books/confirm.html${hash}`, "/api/books/readers/confirm", answer);
const ask = (page) => page.getByRole("button", { name: "Email me the link" });
const confirm = (page) => page.getByRole("button", { name: "Confirm and download" });
const alert = (page) => page.locator("main").getByRole("alert");

test("the books page lists each book with its page count", async ({ page }) => {
  await form(page);
  await expect(page.locator("main article h2")).toHaveText(["The Speed Limit Is Memory", "Lead Flow: Durable n8n Workflows"]);
  await expect(page.locator("main article").first()).toContainText("33 pages");
  await expect(page.locator("main article").last()).toContainText("33 pages");
  await expect(page.locator("main")).toContainText("I will also email you when I publish a new book. You can unsubscribe at any time.");
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
});

test("each book shows its cover, small and without a layout shift", async ({ page, request }) => {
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
    expect((await (await request.get(await cover.getAttribute("src"))).body()).length).toBeLessThan(40000);
  }
});

test("the structured data lists the books without the file links", async ({ page }) => {
  await form(page);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(data.itemListElement.map((item) => item.name)).toEqual(await page.locator("main article h2").allTextContents());
  expect(JSON.stringify(data)).not.toContain(".pdf");
});

test("a reader asks for a book and must check the inbox, with no download", async ({ page }) => {
  const { sent } = await form(page);
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.getByRole("combobox", { name: "Book" }).selectOption({ label: "Lead Flow: Durable n8n Workflows" });
  await page.getByLabel("Email").fill("reader@example.com");
  await ask(page).click();
  await expect(page.getByRole("status")).toHaveText("Check your inbox. I sent a link to reader@example.com. It works for 24 hours.");
  expect(sent).toEqual([{ email: "reader@example.com", book: "lead-flow" }]);
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
  expect(downloads).toBe(0);
});

test("the form needs an email", async ({ page }) => {
  const { sent } = await form(page);
  await ask(page).click();
  await page.getByLabel("Email").fill("no-at-sign");
  await ask(page).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  expect(sent).toEqual([]);
  await expect(page.getByRole("status")).toBeEmpty();
});

test("an email that the API refuses shows an error on the field", async ({ page }) => {
  await form(page, reply(400));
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
    const { box } = await form(page, answer);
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
  await expect(page.getByRole("status").getByRole("link")).toHaveAttribute("href", "/books/lead-flow.pdf");
});

test("an old link, a link without a token, and an unknown book send the reader back to the books", async ({ page }) => {
  for (const [answer, hash] of [
    [reply(400), "#1.2.abc"],
    [reply(400), ""],
    [reply(200, '{"book":"no-such-book"}'), "#1.2.abc"],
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
  box.answer = reply(200, '{"book":"lead-flow"}');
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

test("each book in the form is a real PDF file", async ({ page, request }) => {
  await form(page);
  for (const slug of await page.getByRole("combobox", { name: "Book" }).locator("option").evaluateAll((all) => all.map((o) => o.value))) {
    const file = await (await request.get(`/books/${slug}.pdf`)).body();
    expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("llms.txt lists the books page", () => {
  expect(readFileSync("public/llms.txt", "utf8")).toContain("https://devendram.com/books.html");
});

const uploaded = (slug, title, published_at) => ({
  id: 1, slug, title, summary: `About ${title}.`, pages: 12, has_pdf: true, published_at, updated_at: published_at,
});

test("an uploaded book shows on the books page, in the form, and on the home page", async ({ page }) => {
  await mockApi(page, [], [], [], [uploaded("new-book", "New book", "2026-12-30T10:00:00Z"), uploaded("secret", "Secret draft", null)]);
  await page.goto("/books.html");
  await expect(page.locator("main article h2")).toHaveText(["New book", "The Speed Limit Is Memory", "Lead Flow: Durable n8n Workflows"]);
  const first = page.locator("main article").first();
  await expect(first).toContainText("About New book.");
  await expect(first).toContainText("12 pages");
  await expect(first.locator("img")).toHaveAttribute("src", `${api}/api/books/new-book/cover?v=${Date.parse("2026-12-30T10:00:00Z")}`);
  await expect(page.getByRole("combobox", { name: "Book" }).locator("option")).toHaveCount(3);
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Books" }).getByRole("link").first()).toHaveText("New book");
});

test("an uploaded book downloads from the API with the token of the reader", async ({ page }) => {
  await link(page, reply(200, '{"book":"new-book","title":"New book"}'));
  const wanted = `${api}/api/books/pdf?token=1.2.abc`;
  await page.route(wanted, (route) =>
    route.fulfill({ body: "%PDF-", contentType: "application/pdf", headers: { "content-disposition": 'attachment; filename="new-book.pdf"' } })
  );
  const download = page.waitForEvent("download");
  await confirm(page).click();
  expect((await download).suggestedFilename()).toBe("new-book.pdf");
  await expect(page.getByRole("status")).toContainText("Thank you. The download of New book started.");
  await expect(page.getByRole("status").getByRole("link")).toHaveAttribute("href", wanted);
  await expect(page).toHaveURL(/confirm\.html/);
});
