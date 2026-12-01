export const site = () => process.env.SITE_URL ?? "https://devendram.com";
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Kolkata" });

export const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const style = `body{max-width:36rem;margin:0 auto;padding:3rem 1.5rem;font:18px/1.8 Figtree,system-ui,sans-serif;background:#fbfaf7;color:#1c1c1a}
a{color:inherit;text-underline-offset:4px}h1{font-size:1.5rem;font-weight:400;line-height:1.3;overflow-wrap:anywhere}
.m{color:#77756e;font-size:.9rem}p{overflow-wrap:anywhere}
@media(prefers-color-scheme:dark){body{background:#121211;color:#e8e6df}.m{color:#8d8b84}}`;

export function page({ title, head = "", body, index = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${index ? "" : '<meta name="robots" content="noindex, nofollow">\n'}<title>${esc(title)} - Devendra Mulewa</title>
${head}<style>${style}</style>
</head>
<body>
${body}
<p class="m"><a href="${esc(site())}">Devendra Mulewa</a></p>
</body>
</html>
`;
}

export function renderSharePage(row, hash) {
  const title = row.title || row.url;
  const description = `Saved on ${dateFormat.format(row.created_at)}`;
  const head = `<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(`${site()}/gems/${hash}`)}">
<meta name="description" content="${esc(description)}">
`;
  const body = `<h1>${esc(title)}</h1>
<p><a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(row.url)}</a></p>
<p class="m">${esc(description)}. This link expires on ${dateFormat.format(row.share_expires_at)}.</p>`;
  return page({ title, head, body });
}

export function renderNotFound() {
  return page({ title: "Not found", body: "<h1>This link is not available.</h1>" });
}
