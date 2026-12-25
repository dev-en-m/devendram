import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSitemap, gitDate, generate, latestEssayDate, run } from "../../scripts/sitemap.js";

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

test("generate writes all seven urls, and the essays date when it is known", () => {
  const out = join(mkdtempSync(join(tmpdir(), "sm-")), "sitemap.xml");
  generate(out, () => "2026-05-05", "2026-12-01");
  const xml = readFileSync(out, "utf8");
  expect(xml.match(/<url>/g).length).toBe(7);
  expect(xml).toContain("<loc>https://devendram.com/essays</loc>\n    </url>");
  generate(out, () => "2026-05-05", "2026-12-01", "2026-11-20");
  expect(readFileSync(out, "utf8")).toContain("<loc>https://devendram.com/essays</loc>\n        <lastmod>2026-11-20</lastmod>");
  expect(xml).toContain("<loc>https://devendram.com/work.html</loc>\n        <lastmod>2026-05-05</lastmod>");
});

const feed = (...dates) => dates.map((d) => `<item><pubDate>${d}</pubDate></item>`).join("");

test("latestEssayDate returns the newest pubDate of the feed", async () => {
  const get = async () => ({ ok: true, text: async () => feed("Tue, 03 Nov 2026 10:00:00 GMT", "Fri, 20 Nov 2026 23:30:00 GMT") });
  expect(await latestEssayDate("http://api.test", get)).toBe("2026-11-20");
});

test("latestEssayDate is undefined for an empty feed, an error, or no network", async () => {
  expect(await latestEssayDate("http://api.test", async () => ({ ok: true, text: async () => feed() }))).toBeUndefined();
  expect(await latestEssayDate("http://api.test", async () => ({ ok: false }))).toBeUndefined();
  expect(
    await latestEssayDate("http://api.test", async () => {
      throw new Error("offline");
    })
  ).toBeUndefined();
});

test("run writes the sitemap with the essays date", async () => {
  const out = join(mkdtempSync(join(tmpdir(), "sm-")), "sitemap.xml");
  await run(out, "http://api.test", async () => ({ ok: true, text: async () => feed("Fri, 20 Nov 2026 23:30:00 GMT") }));
  expect(readFileSync(out, "utf8")).toContain("<loc>https://devendram.com/essays</loc>\n        <lastmod>2026-11-20</lastmod>");
});
