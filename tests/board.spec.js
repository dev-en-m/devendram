const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const owner = (page) => page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
const card = (id, col, title, extra = {}) => ({ id, col, title, note: "", tags: [], ...extra });
const seed = () => [
  card(1, "ideas", "Dark theme", { note: "Muted text", tags: ["Site", "CSS"] }),
  card(2, "todo", "Write report"),
  card(3, "todo", "Update profile"),
  card(4, "doing", "Read book"),
  card(5, "done", "Ship gems"),
];
const column = (page, name) => page.getByRole("region", { name });
const expectTitles = (page, name, list) => expect(column(page, name).locator(".board-title")).toHaveText(list);

test("a visitor sees only a log in link, no cards, and the page asks search engines to skip it", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await page.goto("/board.html");
  await expect(page.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login.html?next=/board.html");
  await expect(page.getByText("Dark theme")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Board" })).toHaveCount(0);
});

test("a stored token that the API refuses is dropped", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await page.addInitScript(() => localStorage.setItem("gems_token", "old"));
  await page.goto("/board.html");
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("gems_token"))).toBeNull();
});

test("the owner sees four columns with counts, and a Board link in the header", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await expect(page.getByRole("heading", { name: /^Ideas/ })).toContainText("1");
  await expect(page.getByRole("heading", { name: /^To do/ })).toContainText("2");
  await expectTitles(page, /^To do/, ["Write report", "Update profile"]);
  await expect(page.getByText("Site · CSS")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Board" })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("the owner adds a card and it stays after a reload", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await column(page, /^Doing/).getByRole("button", { name: "+ Add a card" }).click();
  await page.getByLabel("New card title").fill("Fix the nav");
  await page.keyboard.press("Enter");
  await expect(column(page, /^Doing/).getByText("Fix the nav")).toBeVisible();
  await page.reload();
  await expectTitles(page, /^Doing/, ["Read book", "Fix the nav"]);
});

test("the owner edits a card, and Cancel keeps it as it was", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Title").fill("Light theme");
  await page.getByLabel("Note").fill("New note");
  await page.getByLabel(/^Tags/).fill("Site, Color");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Light theme" })).toBeVisible();
  await expect(page.getByText("New note")).toBeVisible();
  await expect(page.getByText("Site · Color")).toBeVisible();

  await page.getByRole("button", { name: "Light theme" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Title").fill("Changed");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Light theme" })).toBeVisible();
});

test("the owner moves a card with the arrows, and focus stays on the card", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Write report" }).click();
  await page.getByRole("button", { name: "Move to Doing" }).click();
  await expectTitles(page, /^Doing/, ["Read book", "Write report"]);
  await expect(page.getByRole("button", { name: "Write report" })).toBeFocused();
  await page.reload();
  await expectTitles(page, /^Doing/, ["Read book", "Write report"]);
});

test("the owner changes the order inside a column with Up and Down", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Update profile" }).click();
  await page.getByRole("button", { name: "Move up" }).click();
  await expectTitles(page, /^To do/, ["Update profile", "Write report"]);
  await page.getByRole("button", { name: "Update profile" }).click();
  await expect(page.getByRole("button", { name: "Move up" })).toBeDisabled();
  await page.getByRole("button", { name: "Move down" }).click();
  await expectTitles(page, /^To do/, ["Write report", "Update profile"]);
});

test("the owner drags a card to another column", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Write report" }).dragTo(column(page, /^Done/).locator(".board-list"), { targetPosition: { x: 20, y: 40 } });
  await expectTitles(page, /^Done/, ["Ship gems", "Write report"]);
  await page.reload();
  await expectTitles(page, /^Done/, ["Ship gems", "Write report"]);
});

test("search filters the cards and shows counts", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByLabel("Search cards").fill("css");
  await expect(page.getByRole("button", { name: "Dark theme" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Write report" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^Ideas/ })).toContainText("1 of 1");
  await expect(page.getByRole("heading", { name: /^To do/ })).toContainText("0 of 2");
  await expect(page.getByText("No cards match.").first()).toBeVisible();
});

test("delete removes a card, and Undo puts it back in the same place", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Write report" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expectTitles(page, /^To do/, ["Update profile"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await expectTitles(page, /^To do/, ["Write report", "Update profile"]);
  await page.reload();
  await expectTitles(page, /^To do/, ["Write report", "Update profile"]);
});

test("a click on a card opens a modal with the full card, and Escape closes it", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Dark theme" }).click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByRole("heading", { name: "Dark theme" })).toBeVisible();
  await expect(modal.getByText("Muted text")).toBeVisible();
  await expect(modal.getByText("Site · CSS")).toBeVisible();
  await expect(modal.getByText("Ideas")).toBeVisible();
  await expect(modal.getByLabel("Title")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Dark theme" })).toBeFocused();
});

test("the modal shows a long note in full, with every link", async ({ page }) => {
  const note = `${"Long line of text. ".repeat(40)}End https://example.com/a and https://example.com/b`;
  await mockApi(page, [], [], [card(1, "ideas", "Read", { note })]);
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Read" }).click();
  const modal = page.getByRole("dialog");
  await expect(modal.locator(".board-note")).toContainText("End https://example.com/a");
  await expect(modal.locator(".board-link a")).toHaveCount(2);
  const box = await modal.locator(".board-note").boundingBox();
  const lineHeight = await modal.locator(".board-note").evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  expect(box.height).toBeGreaterThan(lineHeight * 5);
});

test("the Close button and a click outside the modal close it", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Read book" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Read book" }).click();
  await page.mouse.click(5, 5);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a long edit form is fully visible in the modal", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  await page.getByRole("button", { name: "Read book" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByLabel("Title")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a card note with a link shows the link apart, and Copy copies it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockApi(page, [], [], [card(1, "ideas", "Read", { note: "See https://example.com/a." })]);
  await owner(page);
  await page.goto("/board.html");
  await expect(page.locator(".board-link a")).toHaveAttribute("href", "https://example.com/a");
  await page.getByRole("button", { name: "Copy link" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://example.com/a");
});

test("a long link does not overflow its card", async ({ page }) => {
  const long = "https://example.com/" + "a".repeat(200);
  await mockApi(page, [], [], [card(1, "ideas", "T ".repeat(80), { note: `x ${long}`, tags: ["t ".repeat(80)] }), card(2, "ideas", "Short")]);
  await owner(page);
  await page.goto("/board.html");
  const a = await page.locator(".board-card").first().boundingBox();
  const link = await page.locator(".board-link a").boundingBox();
  expect(link.x + link.width).toBeLessThanOrEqual(a.x + a.width);
  await expect(page.getByRole("button", { name: "Copy link" })).toBeInViewport();
});

test("the board uses the design card and column style", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  const first = page.locator(".board-card").first();
  await expect(first).toHaveCSS("background-color", "rgb(250, 250, 250)");
  await expect(first).toHaveCSS("border-top-color", "rgb(229, 231, 235)");
  await expect(first).toHaveCSS("border-top-left-radius", "4px");
  await expect(first).toHaveCSS("height", await first.evaluate((el) => `${el.getBoundingClientRect().height}px`));
  await expect(page.locator(".board-col h2").first()).toHaveCSS("border-bottom-color", "rgb(229, 231, 235)");
  await expect(page.locator(".board-col h2").first()).toHaveCSS("font-size", "15px");
  await expect(page.getByRole("button", { name: "+ Add a card" }).first()).toHaveCSS("color", "rgb(21, 128, 61)");
});

test("the board sits in the standard page width with the side menu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  const width = (selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().width);
  expect(await width("body")).toBe(1024);
  expect(await width("header")).toBe(200);
  expect(await width("main")).toBeLessThanOrEqual(824);
  await expect(page.getByRole("searchbox", { name: "Search cards" })).toHaveCSS("min-height", "44px");
});

test("a board card has no fixed height", async ({ page }) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
  const plain = await column(page, /^To do/).locator(".board-card").first().evaluate((el) => el.getBoundingClientRect().height);
  expect(plain).toBeLessThan(100);
});
