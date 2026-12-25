import { excerpt, renderBody } from "./essay-text.js";
import { esc, page, site } from "./share-page.js";

const monthYear = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const indexDescription =
  "Essays by Devendra Mulewa, a software engineer in India. Plain text notes on building software, developer tools, AI products, and the work behind them.";
const feedLink = '<link rel="alternate" type="application/rss+xml" title="Essays" href="/essays/feed.xml">\n';
const analytics = ["/analytics.js", "/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"]
  .map((src) => `<script defer src="${src}"></script>\n`)
  .join("");

export function renderEssayIndex(rows, { owner = false } = {}) {
  const list = rows.length
    ? `<ul class="rows">\n${rows
        .map(
          (row) =>
            `<li><a href="/essays/${esc(row.slug)}">${esc(row.title)}</a> <span class="m">${row.published_at ? monthYear.format(row.published_at) : "Draft"}</span></li>`
        )
        .join("\n")}\n</ul>`
    : "<p>Nothing here yet.</p>";
  return page({
    title: "Essays",
    head: `${feedLink}${analytics}<link rel="canonical" href="${esc(site())}/essays">
<meta name="description" content="${esc(indexDescription)}">
<meta property="og:type" content="website">
<meta property="og:title" content="Essays - Devendra Mulewa">
<meta property="og:description" content="${esc(indexDescription)}">
<meta property="og:url" content="${esc(site())}/essays">
<meta property="og:image" content="${esc(site())}/images/share-card.png">
<meta name="twitter:card" content="summary_large_image">
`,
    body: `<h1>Essays</h1>\n${owner ? '<p class="m"><a href="/write.html">Write</a></p>\n' : ""}${list}`,
    index: true,
  });
}

export function renderEssayPage(row) {
  const url = `${site()}/essays/${row.slug}`;
  const description = excerpt(row.body);
  const head = `${feedLink}${analytics}<link rel="canonical" href="${esc(url)}">
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(row.title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
`;
  const body = `<h1>${esc(row.title)}</h1>
<p class="m">${row.published_at ? monthYear.format(row.published_at) : "Draft"}</p>
${renderBody(row.body)}
<p class="m"><a href="/essays">All essays</a></p>`;
  return page({ title: row.title, head, body, index: Boolean(row.published_at) });
}

export function renderFeed(rows) {
  const items = rows
    .slice(0, 50)
    .map((row) => {
      const url = `${site()}/essays/${row.slug}`;
      return `<item>
<title>${esc(row.title)}</title>
<link>${esc(url)}</link>
<guid isPermaLink="true">${esc(url)}</guid>
<pubDate>${row.published_at.toUTCString()}</pubDate>
<description>${esc(renderBody(row.body))}</description>
</item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Essays - Devendra Mulewa</title>
<link>${esc(site())}/essays</link>
<description>Essays by Devendra Mulewa</description>
<atom:link href="${esc(site())}/essays/feed.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>
`;
}

export function renderSitemap(rows) {
  const urls = rows
    .map(
      (row) =>
        `<url><loc>${esc(`${site()}/essays/${row.slug}`)}</loc><lastmod>${(row.updated_at ?? row.created_at).toISOString()}</lastmod></url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
