const { test, expect } = require("@playwright/test");
const { execFileSync } = require("node:child_process");
const { readFileSync, readdirSync } = require("node:fs");
const { mockApi } = require("./mock-api");

const files = readdirSync("public/skills");

test("the landing page links to the skills page, and the header menu does not", async ({ page }) => {
  await mockApi(page, []);
  await page.goto("/");
  await expect(page.locator("main")).toContainText("I also write essays and share skills I make for Claude.");
  await expect(page.locator("main").getByRole("link", { name: "skills", exact: true })).toHaveAttribute("href", "/skills.html");
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /skills/i })).toHaveCount(0);
});

test("the skills page describes the Project Learning Orchestrator", async ({ page }) => {
  await page.goto("/skills.html");
  const item = page.locator("main article").filter({ has: page.getByRole("heading", { name: "Project Learning Orchestrator" }) });
  await expect(item).toHaveCount(1);
  await expect(item).toContainText("teach me to build this");
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("each skill downloads a file, and each file has a skill", async ({ page }) => {
  await page.goto("/skills.html");
  const links = page.locator("main article a[download]");
  await expect(links).toHaveCount(await page.locator("main article").count());
  const names = (await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).map((href) => href.replace("/skills/", ""));
  expect(names.sort()).toEqual([...files].sort());
  const download = page.waitForEvent("download");
  await links.first().click();
  expect((await download).suggestedFilename()).toBe("project-learning-orchestrator.skill");
});

for (const file of files) {
  test(`${file} holds one skill and no private tools`, () => {
    const name = file.replace(/\.skill$/, "");
    const path = `public/skills/${file}`;
    expect(execFileSync("unzip", ["-Z1", path], { encoding: "utf8" }).trim()).toBe(`${name}/SKILL.md`);
    const text = execFileSync("unzip", ["-p", path], { encoding: "utf8" });
    expect(text).toContain(`name: "${name}"`);
    expect(text).not.toMatch(/devendram_gems|add_card|move_card|list_cards|board/i);
  });
}

test("llms.txt lists the skills page", () => {
  expect(readFileSync("public/llms.txt", "utf8")).toContain("https://devendram.com/skills.html");
});
