const { test, expect } = require("@playwright/test");
const { readFileSync, readdirSync, existsSync } = require("node:fs");

const toml = readFileSync("netlify.toml", "utf8");
const rules = [...toml.matchAll(/\[\[redirects\]\]([\s\S]*?)(?=\n\[|$)/g)].map(([, text]) => {
  const value = (key) => text.match(new RegExp(`${key}\\s*=\\s*"?([^"\\n]+)"?`))?.[1].trim();
  return { text, from: value("from"), to: value("to"), status: value("status") };
});
const rule = (from) => rules.find((r) => r.from === from);

test("netlify.toml proxies /gems/* to the share page on the API", () => {
  expect(rule("/gems/*")).toMatchObject({ to: "https://api.devendram.com/share/:splat", status: "200" });
});

test("netlify.toml proxies /essays and /essays/* to the essay pages on the API", () => {
  expect(rule("/essays")).toMatchObject({ to: "https://api.devendram.com/essays", status: "200" });
  expect(rule("/essays/*")).toMatchObject({ to: "https://api.devendram.com/essays/:splat", status: "200" });
});

test("no rule is forced, so real files win", () => {
  expect(rules.length).toBeGreaterThanOrEqual(3);
  for (const { text } of rules) expect(text).not.toMatch(/force\s*=\s*true/);
});

test("no exported file under /gems/ can match a 12 character share hash", () => {
  const hash = /^[A-Za-z0-9_-]{12}$/;
  const names = readdirSync("out/gems");
  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => hash.test(name))).toEqual([]);
});

test("the site exports no file at /essays, so the proxy answers", () => {
  expect(existsSync("out/essays")).toBe(false);
  expect(existsSync("out/essays.html")).toBe(false);
});

test("the Content-Security-Policy still allows inline styles for the proxied page", () => {
  expect(toml).toMatch(/style-src 'self' 'unsafe-inline'/);
});

test("llms.txt and the sitemap list the essays page", () => {
  expect(readFileSync("public/llms.txt", "utf8")).toContain("https://devendram.com/essays");
  expect(readFileSync("public/sitemap.xml", "utf8")).toContain("<loc>https://devendram.com/essays</loc>");
});

test("the header menu has no Essays link", () => {
  expect(readFileSync("app/components/Nav.js", "utf8")).not.toMatch(/essays/i);
});

test("robots.txt lists the site sitemap and the essays sitemap", () => {
  const robots = readFileSync("public/robots.txt", "utf8");
  expect(robots).toContain("Sitemap: https://devendram.com/sitemap.xml");
  expect(robots).toContain("Sitemap: https://devendram.com/essays/sitemap.xml");
});
