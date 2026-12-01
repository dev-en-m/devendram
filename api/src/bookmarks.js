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

export async function addBookmark({ url, title = "", source = "chrome" }) {
  const [row] = await db()`
    insert into bookmarks (url, title, source)
    values (${normalizeUrl(url)}, ${title}, ${source})
    on conflict (url) do update
      set title = coalesce(nullif(excluded.title, ''), bookmarks.title)
    returning *`;
  return row;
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
