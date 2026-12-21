export const site = () => process.env.SITE_URL ?? "https://devendram.com";
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Kolkata" });

export const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const sans = 'Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const serif = '"PT Serif",Georgia,ui-serif,Cambria,"Times New Roman",Times,serif';

const style = `body{margin:0;background:#fff;color:#1e2939;font:16px/24px ${sans}}
.page{box-sizing:border-box;max-width:1024px;margin:0 auto;padding:128px 24px 160px;display:grid;grid-template-columns:200px minmax(0,1fr);align-items:start}
aside{display:flex;flex-direction:column;gap:80px}
.mono{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#15803d;color:#fff;font-size:13px;font-weight:700;text-decoration:none}
nav ul,footer ul,.rows{list-style:none;margin:0;padding:0}
nav ul{display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:20px}
nav a{color:#1e2939;text-decoration:none}nav a:hover,footer a:hover{color:#6a7282}
.name{margin:0 0 80px;font-size:17px;line-height:36px;font-weight:700;letter-spacing:.025em;text-transform:uppercase}
.name a{color:#1e2939;text-decoration:none}
main{max-width:624px;min-width:0;font:16px/28px ${serif};color:#364153}
h1{margin:0 0 8px;font:700 17px/24px ${sans};color:#101828;overflow-wrap:anywhere}
p{margin:0 0 20px;overflow-wrap:anywhere}
a{color:#15803d;text-underline-offset:2px}
.m{color:#6a7282;font:14px/20px ${sans}}
.rows li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 16px;padding:12px 0;border-top:1px solid #f3f4f6}
.rows li:first-child{padding-top:0;border-top:0}
footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 20px;max-width:624px;margin-top:80px;font:14px/20px ${sans};color:#6a7282}
footer ul{display:flex;flex-wrap:wrap;gap:4px 16px}
footer a{color:#6a7282;text-decoration:none}
@media(max-width:760px){.page{display:block;padding:48px 20px 80px}aside{gap:20px;margin-bottom:48px}nav ul{flex-direction:row;flex-wrap:wrap;gap:8px 20px}.name{margin-bottom:48px}}
@media(prefers-color-scheme:dark){body{background:#101828;color:#fff}nav a,.name a{color:#fff}main{color:#d1d5dc}h1{color:#fff}a{color:#4ade80}.m,footer,footer a{color:#99a1af}.rows li{border-top-color:#364153}.rows li:first-child{border-top-color:transparent}}`;

const menu = [
  ["/", "Home"],
  ["/work.html", "Work"],
  ["/gems.html", "Gems"],
  ["/things.html", "Things"],
];

const resume = "https://drive.google.com/file/d/1UA_P0h3RzOFDW6-6Bz0_c33vS2OEr2xJ/view?usp=sharing";

const social = [
  ["X", "https://x.com/Devendra5101"],
  ["LinkedIn", "https://linkedin.com/in/devendramulewa"],
  ["GitHub", "https://github.com/dev-en-m"],
  ["Upwork", "https://www.upwork.com/freelancers/~01f65a9370e897fcef?mp_source=share"],
];

const chrome = (body) => `<div class="page">
<aside>
<a class="mono" href="${esc(site())}" aria-label="DM, Devendra Mulewa, home">DM</a>
<nav aria-label="Main navigation">
<ul>
${menu.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("\n")}
<li><a href="${esc(resume)}" target="_blank" rel="noopener noreferrer">Resume</a></li>
</ul>
</nav>
</aside>
<div>
<p class="name"><a href="${esc(site())}">Devendra Mulewa</a></p>
<main>
${body}
</main>
<footer>
<span>&copy; Devendra Mulewa</span>
<ul>
<li><a href="/essays">Essays</a></li>
${social.map(([label, href]) => `<li><a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a></li>`).join("\n")}
</ul>
</footer>
</div>
</div>`;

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
${chrome(body)}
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
