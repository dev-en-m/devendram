const { test, expect } = require("@playwright/test");
const { readFileSync, readdirSync } = require("node:fs");

const toml = readFileSync("netlify.toml", "utf8");
const rule = toml.match(/\[\[redirects\]\]([\s\S]*?)(?=\n\[|$)/)?.[1] ?? "";
const value = (key) => rule.match(new RegExp(`${key}\\s*=\\s*"?([^"\\n]+)"?`))?.[1].trim();

test("netlify.toml proxies /gems/* to the share page on the API", () => {
  expect(value("from")).toBe("/gems/*");
  expect(value("to")).toBe("https://api.devendram.com/share/:splat");
  expect(value("status")).toBe("200");
});

test("the rule is not forced, so real files win", () => {
  expect(rule).not.toMatch(/force\s*=\s*true/);
});

test("no exported file under /gems/ can match a 12 character share hash", () => {
  const hash = /^[A-Za-z0-9_-]{12}$/;
  const names = readdirSync("out/gems");
  expect(names.length).toBeGreaterThan(0);
  expect(names.filter((name) => hash.test(name))).toEqual([]);
});

test("the Content-Security-Policy still allows inline styles for the proxied page", () => {
  expect(toml).toMatch(/style-src 'self' 'unsafe-inline'/);
});
