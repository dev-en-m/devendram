const { test, expect } = require("@playwright/test");

const line = async (request, name) =>
  (await (await request.get("/llms.txt")).text()).split("\n").find((row) => row.startsWith(`- [${name}]`));

test("llms.txt names each project on the Things page, in the same order", async ({ page, request }) => {
  await page.goto("/things.html");
  const names = await page.locator(".thing-row h2").allTextContents();
  const text = await line(request, "Things");
  const places = names.map((name) => text.indexOf(`${name} (`));
  expect(names.length).toBeGreaterThan(0);
  expect(places).not.toContain(-1);
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(text.match(/ \(/g)).toHaveLength(names.length);
});

test("llms.txt names each organization on the Work page", async ({ page, request }) => {
  await page.goto("/work.html");
  const headings = await page.locator(".work-item h2").allTextContents();
  const text = await line(request, "Work");
  expect(headings.length).toBeGreaterThan(0);
  for (const heading of headings) expect(text).toContain(heading.split(", ").at(-1));
  for (const old of ["NOWAQ", "Bruno", "doctor appointment"]) expect(text).not.toContain(old);
});
