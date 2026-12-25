const { spawnSync } = require("node:child_process");
const { writeFileSync } = require("node:fs");

const SITE = "https://devendram.com";
const PAGES = [
  ["/", "app/page.js"],
  ["/work.html", "app/work/page.js"],
  ["/gems.html", "app/gems/page.js"],
  ["/things.html", "app/things/page.js"],
  ["/skills.html", "app/skills/page.js"],
  ["/books.html", "app/books/page.js"],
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

async function latestEssayDate(api, get = fetch) {
  try {
    const res = await get(`${api}/essays/feed.xml`);
    if (!res.ok) return undefined;
    const xml = await res.text();
    const times = [...xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)].map((m) => Date.parse(m[1]));
    return times.length ? new Date(Math.max(...times)).toISOString().slice(0, 10) : undefined;
  } catch {
    return undefined;
  }
}

function generate(out, dateOf, today, essaysDate) {
  const entries = PAGES.map(([path, file]) => [SITE + path, dateOf(file, today)]);
  entries.push([`${SITE}/essays`, essaysDate]);
  writeFileSync(out, buildSitemap(entries));
}

async function run(out, api, get = fetch) {
  generate(out, gitDate, new Date().toISOString().slice(0, 10), await latestEssayDate(api, get));
}

if (require.main === module) run("public/sitemap.xml", process.env.NEXT_PUBLIC_API_URL ?? "https://api.devendram.com");

module.exports = { buildSitemap, gitDate, generate, latestEssayDate, run };
