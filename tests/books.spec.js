const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { api } = require("./mock-api");

const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };

async function readers(page, answer = (route) => route.fulfill({ status: 204, headers })) {
  const saved = [];
  await page.route(`${api}/**`, (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (new URL(request.url()).pathname !== "/api/books/readers") return route.abort();
    saved.push(request.postDataJSON());
    return answer(route);
  });
  await page.goto("/books.html");
  return saved;
}

const button = (page) => page.getByRole("button", { name: "Download" });

test("the books page lists each book with its page count", async ({ page }) => {
  await readers(page);
  await expect(page.locator("main article h2")).toHaveText(["The Speed Limit Is Memory", "Lead Flow: Durable n8n Workflows"]);
  await expect(page.locator("main article").first()).toContainText("33 pages");
  await expect(page.locator("main article").last()).toContainText("58 pages");
  await expect(page.locator("main")).toContainText("I will email you when I publish a new book. You can unsubscribe at any time.");
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(0);
});

test("the structured data lists the books without the file links", async ({ page }) => {
  await readers(page);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(data.itemListElement.map((item) => item.name)).toEqual(await page.locator("main article h2").allTextContents());
  expect(JSON.stringify(data)).not.toContain(".pdf");
});

test("a reader selects a book, gives an email, and gets the PDF", async ({ page }) => {
  const saved = await readers(page);
  await page.getByRole("combobox", { name: "Book" }).selectOption({ label: "Lead Flow: Durable n8n Workflows" });
  await page.getByLabel("Email").fill("reader@example.com");
  const download = page.waitForEvent("download");
  await button(page).click();
  expect((await download).suggestedFilename()).toBe("lead-flow.pdf");
  expect(saved).toEqual([{ email: "reader@example.com", book: "lead-flow" }]);
  await expect(page.getByRole("status")).toContainText("The download started.");
  await expect(page.getByRole("status").getByRole("link")).toHaveAttribute("href", "/books/lead-flow.pdf");
});

test("the form needs an email", async ({ page }) => {
  const saved = await readers(page);
  await button(page).click();
  await page.getByLabel("Email").fill("no-at-sign");
  await button(page).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  expect(saved).toEqual([]);
  await expect(page.getByRole("status")).toBeEmpty();
});

test("an email that the API refuses shows an error and no download", async ({ page }) => {
  await readers(page, (route) => route.fulfill({ status: 400, headers, body: "{}" }));
  await page.getByLabel("Email").fill("reader@localhost");
  await button(page).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("Check the email address");
  await expect(page.getByLabel("Email")).toBeFocused();
  await expect(page.getByRole("status")).toBeEmpty();
  await page.getByLabel("Email").fill("reader@example.com");
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

for (const [name, answer] of [
  ["is down", (route) => route.abort()],
  ["is at its limit", (route) => route.fulfill({ status: 429, headers, body: "{}" })],
]) {
  test(`the reader still gets the PDF when the API ${name}`, async ({ page }) => {
    await readers(page, answer);
    await page.getByLabel("Email").fill("reader@example.com");
    const download = page.waitForEvent("download");
    await button(page).click();
    expect((await download).suggestedFilename()).toBe("the-speed-limit-is-memory.pdf");
  });
}

test("each book in the form is a real PDF file", async ({ page, request }) => {
  await readers(page);
  for (const slug of await page.getByRole("combobox", { name: "Book" }).locator("option").evaluateAll((all) => all.map((o) => o.value))) {
    const file = await (await request.get(`/books/${slug}.pdf`)).body();
    expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("llms.txt lists the books page", () => {
  expect(readFileSync("public/llms.txt", "utf8")).toContain("https://devendram.com/books.html");
});
