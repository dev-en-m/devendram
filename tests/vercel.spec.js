const { test, expect } = require("@playwright/test");
const { readFileSync, readdirSync, existsSync } = require("node:fs");

const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const rule = (source) => config.rewrites.find((r) => r.source === source);

test("vercel.json proxies /gems/:hash to the share page on the API", () => {
  expect(rule("/gems/:hash")).toEqual({ source: "/gems/:hash", destination: "https://api.devendram.com/share/:hash" });
});

test("vercel.json proxies /essays and /essays/:path* to the essay pages on the API", () => {
  expect(rule("/essays")).toEqual({ source: "/essays", destination: "https://api.devendram.com/essays" });
  expect(rule("/essays/:path*")).toEqual({ source: "/essays/:path*", destination: "https://api.devendram.com/essays/:path*" });
});

test("vercel.json sends /resume.pdf to the resume on Google Drive with a temporary redirect", () => {
  expect(config.redirects).toContainEqual({ source: "/resume.pdf", destination: "https://drive.google.com/file/d/1UA_P0h3RzOFDW6-6Bz0_c33vS2OEr2xJ/view?usp=sharing", permanent: false });
});

test("vercel.json sends the removed archive page to the work page with a permanent redirect", () => {
  expect(config.redirects).toContainEqual({ source: "/archive.html", destination: "/work.html", permanent: true });
});

test("vercel.json sends the removed portrait share image to the share card", () => {
  expect(config.redirects).toContainEqual({ source: "/images/og.jpg", destination: "/images/share-card.png", permanent: true });
});

test("vercel.json uses rewrites and no routes, so real files win", () => {
  expect(config.rewrites.length).toBeGreaterThanOrEqual(3);
  expect(config.routes).toBeUndefined();
});

test("vercel.json keeps the .html urls and builds the static export", () => {
  expect(config.cleanUrls).toBe(false);
  expect(config.outputDirectory).toBe("out");
});

test("vercel.json deploys only the main branch", () => {
  expect(config.git).toEqual({ deploymentEnabled: { main: true, "*": false } });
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
  expect(JSON.stringify(config.headers)).toMatch(/style-src 'self' 'unsafe-inline'/);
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

test("vercel.json asks search engines to skip the book files, but not the books page", () => {
  const { headers } = config.headers.find((h) => h.source === "/books/(.*)");
  expect(headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
});
