const { test, expect } = require("@playwright/test");
const { mockApi } = require("./mock-api");

const owner = (page) => page.addInitScript(() => localStorage.setItem("gems_token", "e2e-token"));
const card = (id, col, title, extra = {}) => ({ id, col, title, note: "", tags: [], ...extra });
const seed = () => [
  card(1, "ideas", "Dark theme", { note: "Muted text", tags: ["Site"] }),
  card(2, "todo", "Write report"),
  card(3, "todo", "Update profile"),
  card(4, "doing", "Read book"),
  card(5, "done", "Ship gems"),
];
const column = (page, name) => page.getByRole("region", { name });
const open = async (page) => {
  await mockApi(page, [], [], seed());
  await owner(page);
  await page.goto("/board.html");
};

test.describe("phone", () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

  test("the page does not scroll sideways", async ({ page }) => {
    await open(page);
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1]);
  });

  test("every control is at least 32 px high", async ({ page }) => {
    await open(page);
    const small = await page.$$eval(".board button, input[type=search]", (nodes) =>
      nodes.filter((n) => n.offsetParent && n.getBoundingClientRect().height < 32).map((n) => `${n.textContent.trim() || n.type}: ${n.getBoundingClientRect().height}`)
    );
    expect(small).toEqual([]);
  });

  test("the owner moves a card with taps only", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Write report" }).tap();
    await page.getByRole("button", { name: "Move to Doing" }).tap();
    await expect(column(page, /^Doing/).locator(".board-title")).toHaveText(["Read book", "Write report"]);
  });

  test("the card dialog fits the screen", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).tap();
    const box = await page.getByRole("dialog").boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
    expect(box.y + box.height).toBeLessThanOrEqual(667);
  });
});

test.describe("keyboard", () => {
  test("the owner adds, edits, and moves a card with the keyboard only", async ({ page }) => {
    await open(page);
    await column(page, /^To do/).getByRole("button", { name: "+ Add a card" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("New card title")).toBeFocused();
    await page.keyboard.type("Call dentist");
    await page.keyboard.press("Enter");
    await expect(column(page, /^To do/).getByText("Call dentist")).toBeVisible();
    await page.getByRole("button", { name: "Call dentist" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Edit" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Title")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Call the dentist");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("button", { name: "Call the dentist" })).toBeFocused();
  });

  test("Tab stays inside the open dialog", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement.closest("dialog"))).toBe(true);
  });

  test("Escape closes the add form", async ({ page }) => {
    await open(page);
    await column(page, /^Done/).getByRole("button", { name: "+ Add a card" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByLabel("New card title")).toHaveCount(0);
  });
});

test.describe("mistakes and errors", () => {
  test("an empty title keeps the add form open and focused", async ({ page }) => {
    await open(page);
    await column(page, /^Done/).getByRole("button", { name: "+ Add a card" }).click();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("New card title")).toBeFocused();
    await expect(page.locator(".board-card")).toHaveCount(5);
  });

  test("an empty title in the edit form does not erase the card", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Read book" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("   ");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("button", { name: "Read book" })).toBeVisible();
  });

  test("a failed save shows a message and the board loads again", async ({ page }) => {
    await open(page);
    await page.route("http://api.test/api/board/4", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "{}" })
        : route.fallback()
    );
    await page.getByRole("button", { name: "Read book" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("Changed");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status")).toContainText("Something went wrong");
    await expect(page.getByRole("button", { name: "Read book" })).toBeVisible();
  });

  test("the delete toast lasts long enough to press Undo", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Read book" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(3000);
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  });

  test("a search with no match tells the owner, and clearing it brings the cards back", async ({ page }) => {
    await open(page);
    await page.getByLabel("Search cards").fill("zzz");
    await expect(page.getByText("No cards match.")).toHaveCount(4);
    await page.getByLabel("Search cards").fill("");
    await expect(page.locator(".board-card")).toHaveCount(5);
  });
});

test("the owner finishes the main tasks in a short time", async ({ page }) => {
  await open(page);
  const start = Date.now();
  await column(page, /^Ideas/).getByRole("button", { name: "+ Add a card" }).click();
  await page.keyboard.type("New idea");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "New idea" }).click();
  await page.getByRole("button", { name: "Move to To do" }).click();
  await expect(column(page, /^To do/).getByText("New idea")).toBeVisible();
  expect(Date.now() - start).toBeLessThan(5000);
});

test.describe("modal", () => {
  const dialog = (page) => page.getByRole("dialog");

  test("the dialog opens with focus on Edit and returns focus to the card on close", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(page.getByRole("button", { name: "Edit" })).toBeFocused();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("button", { name: "Dark theme" })).toBeFocused();
  });

  test("a click inside the dialog does not close it", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await dialog(page).getByRole("heading", { name: "Dark theme" }).click();
    await expect(dialog(page)).toBeVisible();
  });

  test("the dialog shows the column name, note, and tags", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(dialog(page).getByText("Ideas")).toBeVisible();
    await expect(dialog(page).getByText("Muted text")).toBeVisible();
    await expect(dialog(page).getByText("Site")).toBeVisible();
  });

  test("the edit form starts with the card values", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await expect(page.getByLabel("Title")).toHaveValue("Dark theme");
    await expect(page.getByLabel("Note")).toHaveValue("Muted text");
    await expect(page.getByLabel(/^Tags/)).toHaveValue("Site");
  });

  test("Escape in the edit form closes the dialog and drops the change", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("Dropped");
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Dark theme" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Dropped" })).toHaveCount(0);
  });

  test("the move buttons are off at the edges", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(page.getByRole("button", { name: "Move left" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Move up" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Move down" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Move to To do" })).toBeEnabled();
    await page.getByRole("button", { name: "Close" }).click();
    await page.getByRole("button", { name: "Ship gems" }).click();
    await expect(page.getByRole("button", { name: "Move right" })).toBeDisabled();
  });

  test("a move from the dialog closes it and shows a message", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.getByRole("button", { name: "Move to To do" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("Moved to To do");
  });

  test("Delete in the dialog closes it, and Undo restores the card", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Dark theme" })).toHaveCount(0);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Dark theme" })).toBeVisible();
  });

  test("a tag list with dots and commas is saved as separate tags", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel(/^Tags/).fill("One · Two, Three");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("One · Two · Three")).toBeVisible();
  });

  test("a long title wraps inside the dialog without sideways scroll", async ({ page }) => {
    await mockApi(page, [], [], [card(1, "ideas", "word ".repeat(60) + "x".repeat(80))]);
    await owner(page);
    await page.goto("/board.html");
    await page.locator(".board-title").click();
    const fits = await dialog(page).evaluate((node) => node.scrollWidth <= node.clientWidth);
    expect(fits).toBe(true);
  });

  test("the page behind the dialog does not scroll", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 500);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  });

  test("the dialog has an accessible name", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Dark theme" }).click();
    const name = await dialog(page).evaluate((node) => node.getAttribute("aria-label") || node.getAttribute("aria-labelledby"));
    expect(name).toBeTruthy();
  });
});

test.describe("more features", () => {
  test("a column count goes up when a card is added and down when it is deleted", async ({ page }) => {
    await open(page);
    const heading = page.getByRole("heading", { name: /^Done/ });
    await expect(heading).toContainText("1");
    await column(page, /^Done/).getByRole("button", { name: "+ Add a card" }).click();
    await page.keyboard.type("Another");
    await page.keyboard.press("Enter");
    await expect(heading).toContainText("2");
    await page.getByRole("button", { name: "Another" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(heading).toContainText("1");
  });

  test("Cancel closes the add form and keeps the cards", async ({ page }) => {
    await open(page);
    await column(page, /^Done/).getByRole("button", { name: "+ Add a card" }).click();
    await page.getByLabel("New card title").fill("Draft");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByLabel("New card title")).toHaveCount(0);
    await expect(page.getByText("Draft")).toHaveCount(0);
  });

  test("Shift+Enter adds a new line in the add form instead of a card", async ({ page }) => {
    await open(page);
    await column(page, /^Done/).getByRole("button", { name: "+ Add a card" }).click();
    await page.keyboard.type("Line one");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("Line two");
    await expect(page.locator(".board-card")).toHaveCount(5);
    await expect(page.getByLabel("New card title")).toHaveValue("Line one\nLine two");
  });

  test("an empty column shows a hint", async ({ page }) => {
    await mockApi(page, [], [], []);
    await owner(page);
    await page.goto("/board.html");
    await expect(page.getByText("Nothing here yet.")).toHaveCount(4);
  });

  test("search matches a tag and ignores case", async ({ page }) => {
    await open(page);
    await page.getByLabel("Search cards").fill("SITE");
    await expect(page.getByRole("button", { name: "Dark theme" })).toBeVisible();
    await expect(page.locator(".board-card")).toHaveCount(1);
  });

  test("cards cannot be dragged while a search is active", async ({ page }) => {
    await open(page);
    await expect(page.locator(".board-card").first()).toHaveAttribute("draggable", "true");
    await page.getByLabel("Search cards").fill("a");
    await expect(page.locator(".board-card").first()).toHaveAttribute("draggable", "false");
  });

  test("a drag shows a drop marker and the marker goes away after the drop", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Write report" }).dragTo(column(page, /^Doing/).locator(".board-list"), { targetPosition: { x: 20, y: 5 } });
    await expect(page.locator(".board-drop")).toHaveCount(0);
    await expect(column(page, /^Doing/).locator(".board-title")).toHaveText(["Write report", "Read book"]);
  });

  test("a failed move loads the board again and puts the card back", async ({ page }) => {
    await open(page);
    await page.route("http://api.test/api/board/2/move", (route) =>
      route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "{}" })
    );
    await page.getByRole("button", { name: "Write report" }).click();
    await page.getByRole("button", { name: "Move to Doing" }).click();
    await expect(column(page, /^To do/).locator(".board-title")).toHaveText(["Write report", "Update profile"]);
  });

  test("the toast goes away by itself", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Write report" }).click();
    await page.getByRole("button", { name: "Move to Doing" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByRole("status")).toHaveCount(0, { timeout: 7000 });
  });

  test("a stored token that the API refuses while the owner edits sends the owner to log in", async ({ page }) => {
    await open(page);
    await page.route("http://api.test/api/board/4", (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({ status: 401, headers: { "access-control-allow-origin": "*" }, body: "{}" })
        : route.fallback()
    );
    await page.getByRole("button", { name: "Read book" }).click();
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("Changed");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  });
});
