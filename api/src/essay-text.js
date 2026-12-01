import { esc } from "./share-page.js";

const URL_PATTERN = /https?:\/\/(?:(?!&quot;|&#39;|&lt;|&gt;)[^\s<])+/g;

function linkify(escaped) {
  return escaped.replace(URL_PATTERN, (match) => {
    const url = match.replace(/[.,;:!?)]+$/, "");
    const rest = match.slice(url.length);
    return `<a href="${url}" rel="noopener noreferrer">${url}</a>${rest}`;
  });
}

export function renderBody(text) {
  return text
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((block) => `<p>${linkify(esc(block)).replace(/\n/g, "<br>\n")}</p>`)
    .join("\n");
}

export function slugify(title) {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "essay";
}

export function excerpt(text, length = 160) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > length ? `${flat.slice(0, length).trimEnd()}…` : flat;
}
