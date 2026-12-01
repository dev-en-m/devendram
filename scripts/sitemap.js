const { spawnSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");

const SITE = "https://devendram.com";
const PAGES = [
  ["/", "app/page.js"],
  ["/work.html", "app/work/page.js"],
  ["/gems.html", "app/gems/page.js"],
  ["/things.html", "app/things/page.js"],
  ["/archive.html", "app/archive/page.js"],
];

function buildSitemap(entries) {
  const urls = entries
    .map(([url, date]) => `    <url>\n        <loc>${url}</loc>\n${date ? `        <lastmod>${date}</lastmod>\n` : ""}    </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function gitDate(file, fallback) {
  const r = spawnSync("git", ["log", "-1", "--format=%cs", "--", file], { encoding: "utf8" });
  return (r.stdout || "").trim() || fallback;
}

function generate(out, dateOf, today) {
  const entries = PAGES.map(([path, file]) => [SITE + path, dateOf(file, today)]);
  entries.push([`${SITE}/essays`]);
  writeFileSync(out, buildSitemap(entries));
}

if (require.main === module) generate("public/sitemap.xml", gitDate, new Date().toISOString().slice(0, 10));

module.exports = { buildSitemap, gitDate, generate };
