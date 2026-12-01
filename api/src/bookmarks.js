import { db } from "./db.js";

export const SOURCES = ["chrome", "x"];

export function normalizeUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error("invalid url");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("invalid url");
  if (/^(mobile\.)?twitter\.com$/.test(url.hostname)) url.hostname = "x.com";
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (key.startsWith("utm_")) url.searchParams.delete(key);
  }
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
  return url.toString();
}

export async function ensureSchema() {
  await db()`
    create table if not exists bookmarks (
      id bigserial primary key,
      url text not null unique,
      title text not null default '',
      source text not null default 'chrome',
      is_public boolean not null default false,
      created_at timestamptz not null default now()
    )`;
}

export function parseDate(value) {
  if (value === undefined || value === null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 86400000) throw new Error("invalid date");
  return date;
}

export async function addBookmark({ url, title = "", source = "chrome", createdAt }) {
  const [row] = await db()`
    insert into bookmarks (url, title, source, created_at)
    values (${normalizeUrl(url)}, ${title}, ${source}, ${createdAt ?? new Date()})
    on conflict (url) do update
      set title = coalesce(nullif(excluded.title, ''), bookmarks.title),
          created_at = least(bookmarks.created_at, excluded.created_at)
    returning *`;
  return row;
}

export async function importBookmarks(items) {
  const byUrl = new Map();
  let skipped = 0;
  for (const item of items) {
    try {
      const source = item.source ?? "chrome";
      if (!SOURCES.includes(source)) throw new Error("invalid source");
      const url = normalizeUrl(item.url);
      const createdAt = parseDate(item.created_at) ?? new Date();
      const previous = byUrl.get(url);
      byUrl.set(url, {
        url,
        title: item.title || previous?.title || "",
        source,
        created_at: previous && previous.created_at < createdAt ? previous.created_at : createdAt,
      });
    } catch {
      skipped += 1;
    }
  }
  const rows = [...byUrl.values()];
  if (rows.length > 0) {
    await db()`
      insert into bookmarks ${db()(rows, "url", "title", "source", "created_at")}
      on conflict (url) do update
        set title = coalesce(nullif(excluded.title, ''), bookmarks.title),
            created_at = least(bookmarks.created_at, excluded.created_at)`;
  }
  return { saved: rows.length, skipped };
}

export function listBookmarks({ includePrivate }) {
  return db()`
    select * from bookmarks
    where ${includePrivate} or is_public
    order by created_at desc, id desc`;
}

export async function setPublic(id, isPublic) {
  const [row] = await db()`update bookmarks set is_public = ${isPublic} where id = ${id} returning *`;
  return row ?? null;
}

export async function removeBookmark(id) {
  const rows = await db()`delete from bookmarks where id = ${id} returning id`;
  return rows.length > 0;
}
