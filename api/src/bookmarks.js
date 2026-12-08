import { randomBytes } from "node:crypto";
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
  await db()`alter table bookmarks add column if not exists share_id text unique`;
  await db()`alter table bookmarks add column if not exists share_expires_at timestamptz`;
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
  let added = 0;
  if (rows.length > 0) {
    const results = await db()`
      insert into bookmarks ${db()(rows, "url", "title", "source", "created_at")}
      on conflict (url) do update
        set title = coalesce(nullif(excluded.title, ''), bookmarks.title),
            created_at = least(bookmarks.created_at, excluded.created_at)
      returning (xmax = 0) as inserted`;
    added = results.filter((row) => row.inserted).length;
  }
  return { saved: rows.length, skipped, added };
}

export function listBookmarks({ includePrivate }) {
  if (includePrivate) {
    return db()`
      select id, url, title, source, is_public, created_at,
        case when share_expires_at > now() then share_id end as share_id,
        case when share_expires_at > now() then share_expires_at end as share_expires_at
      from bookmarks
      order by created_at desc, id desc`;
  }
  return db()`
    select id, url, title, source, is_public, created_at from bookmarks
    where is_public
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

const SHARE_DAYS = 7;
export const SHARE_ID = /^[A-Za-z0-9_-]{12}$/;

export async function createShare(id, now = new Date()) {
  const [row] = await db()`select share_id, share_expires_at from bookmarks where id = ${id}`;
  if (!row) return null;
  if (row.share_id && row.share_expires_at > now) return row;
  const expires = new Date(now.getTime() + SHARE_DAYS * 86400000);
  const [shared] = await db()`
    update bookmarks set share_id = ${randomBytes(9).toString("base64url")}, share_expires_at = ${expires}
    where id = ${id}
    returning share_id, share_expires_at`;
  return shared;
}

export async function stopShare(id) {
  const rows = await db()`
    update bookmarks set share_id = null, share_expires_at = null where id = ${id} returning id`;
  return rows.length > 0;
}

export async function getShared(hash, now = new Date()) {
  const [row] = await db()`
    select url, title, source, created_at, share_expires_at from bookmarks
    where share_id = ${hash} and share_expires_at > ${now}`;
  return row ?? null;
}
