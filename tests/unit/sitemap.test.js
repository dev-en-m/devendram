import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSitemap, gitDate, generate } from "../../scripts/sitemap.js";

test("builds xml from url and date pairs", () => {
  const xml = buildSitemap([["https://a.test/", "2026-01-02"], ["https://a.test/x", "2026-02-03"]]);
  expect(xml).toContain("<loc>https://a.test/</loc>\n        <lastmod>2026-01-02</lastmod>");
  expect(xml).toContain("<loc>https://a.test/x</loc>");
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
});

test("an entry without a date has no lastmod", () => {
  const xml = buildSitemap([["https://a.test/", undefined]]);
  expect(xml).toContain("<loc>https://a.test/</loc>\n    </url>");
  expect(xml).not.toContain("lastmod");
});

test("gitDate returns the last commit date of a tracked file", () => {
  expect(gitDate("package.json", "x")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("gitDate falls back when git has no date", () => {
  expect(gitDate("no/such/file.js", "2026-12-01")).toBe("2026-12-01");
});

test("generate writes all six urls", () => {
  const out = join(mkdtempSync(join(tmpdir(), "sm-")), "sitemap.xml");
  generate(out, () => "2026-05-05", "2026-12-01");
  const xml = readFileSync(out, "utf8");
  expect(xml.match(/<url>/g).length).toBe(6);
  expect(xml).toContain("<loc>https://devendram.com/essays</loc>\n    </url>");
  expect(xml).toContain("<loc>https://devendram.com/work.html</loc>\n        <lastmod>2026-05-05</lastmod>");
});
