import { db } from "./db.js";
import { slugify } from "./essay-text.js";

export async function ensureEssaySchema() {
  await db()`
    create table if not exists essays (
      id bigserial primary key,
      slug text not null unique,
      title text not null,
      body text not null default '',
      published_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`;
}

const isTaken = (error) => error.code === "23505";

export async function createEssay({ title, body = "", slug }) {
  const base = slug ?? slugify(title);
  for (let n = 1; ; n += 1) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    try {
      const [row] = await db()`
        insert into essays (slug, title, body) values (${candidate}, ${title}, ${body}) returning *`;
      return row;
    } catch (error) {
      if (!isTaken(error)) throw error;
    }
  }
}

export async function updateEssay(id, { title, body, slug }) {
  try {
    const [row] = await db()`
      update essays set
        title = coalesce(${title ?? null}, title),
        body = coalesce(${body ?? null}, body),
        slug = coalesce(${slug ?? null}, slug),
        updated_at = now()
      where id = ${id}
      returning *`;
    return row ?? null;
  } catch (error) {
    if (isTaken(error)) throw new Error("slug taken");
    throw error;
  }
}

export async function publishEssay(id) {
  const [row] = await db()`
    update essays set published_at = coalesce(published_at, now()) where id = ${id} returning *`;
  return row ?? null;
}

export async function unpublishEssay(id) {
  const [row] = await db()`update essays set published_at = null where id = ${id} returning *`;
  return row ?? null;
}

export function listEssays() {
  return db()`
    select id, slug, title, published_at, created_at, updated_at from essays
    order by created_at desc, id desc`;
}

export async function getEssay(id) {
  const [row] = await db()`select * from essays where id = ${id}`;
  return row ?? null;
}

export function listPublished() {
  return db()`
    select id, slug, title, body, published_at, created_at, updated_at from essays
    where published_at is not null
    order by published_at desc, id desc`;
}

export async function getPublishedBySlug(slug) {
  const [row] = await db()`select * from essays where slug = ${slug} and published_at is not null`;
  return row ?? null;
}

export async function deleteEssay(id) {
  return (await db()`delete from essays where id = ${id} returning id`).length > 0;
}

export function listForOwner() {
  return db()`
    select id, slug, title, body, published_at, updated_at from essays
    order by coalesce(published_at, updated_at) desc, id desc`;
}

export async function getEssayBySlug(slug) {
  const [row] = await db()`select * from essays where slug = ${slug}`;
  return row ?? null;
}
