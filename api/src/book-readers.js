import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { db } from "./db.js";

export const LIMITS = { day: 100, address: 3, visitor: 10 };

const EMAIL = /^[a-z0-9_][a-z0-9._%+'-]*@(?:[a-z0-9-]+\.)+[a-z]{2,}$/;
const BOOK = /^[a-z0-9-]{1,80}$/;
const TOKEN = /^(\d{1,9})\.(\d{1,15})\.([a-f0-9]{64})$/;
const HOUR = 3600000;

export async function ensureBookReaderSchema() {
  await db()`
    create table if not exists book_readers (
      id serial primary key,
      email text not null,
      book text not null,
      created_at timestamptz not null default now(),
      unique (email, book)
    )`;
  await db()`alter table book_readers add column if not exists confirmed_at timestamptz`;
  await db()`
    create table if not exists book_emails (
      id uuid primary key,
      email text not null,
      sent_at timestamptz not null default now()
    )`;
}

export function readReader(input) {
  const { email, book } = input ?? {};
  if (typeof email !== "string" || typeof book !== "string") return null;
  const address = email.trim().toLowerCase();
  if (address.length > 254 || !EMAIL.test(address) || !BOOK.test(book)) return null;
  return { email: address, book };
}

const visitors = new Map();
let hour = 0;

export function visitorMayAsk(address) {
  const now = Math.floor(Date.now() / HOUR);
  if (now !== hour) {
    hour = now;
    visitors.clear();
  }
  const count = (visitors.get(address) ?? 0) + 1;
  visitors.set(address, count);
  return count <= LIMITS.visitor;
}

export function reserveEmail(email) {
  return db().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('book_emails'))`;
    await tx`delete from book_emails where sent_at < now() - interval '1 day'`;
    const [{ day, address }] = await tx`
      select count(*)::int as day, (count(*) filter (where email = ${email}))::int as address from book_emails`;
    if (day >= LIMITS.day || address >= LIMITS.address) return null;
    const id = randomUUID();
    await tx`insert into book_emails (id, email) values (${id}, ${email})`;
    return id;
  });
}

export async function releaseEmail(id) {
  await db()`delete from book_emails where id = ${id}`;
}

export async function saveReader({ email, book }) {
  await db()`delete from book_readers where confirmed_at is null and created_at < now() - interval '7 days'`;
  const [{ id }] = await db()`
    insert into book_readers (email, book) values (${email}, ${book})
    on conflict (email, book) do update
      set created_at = case when book_readers.confirmed_at is null then now() else book_readers.created_at end
    returning id`;
  return id;
}

const sign = (id, expires) =>
  createHmac("sha256", process.env.API_TOKEN).update(`book-confirm:${id}.${expires}`).digest("hex");

export function confirmToken(id, now = Date.now()) {
  const expires = now + 24 * HOUR;
  return `${id}.${expires}.${sign(id, expires)}`;
}

function readerId(token) {
  const [, id, expires, signature] = (process.env.API_TOKEN && TOKEN.exec(token)) || [];
  if (!id || Number(expires) < Date.now()) return null;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(sign(id, expires))) ? Number(id) : null;
}

export async function confirmReader(token) {
  const [row] = await db()`
    update book_readers set confirmed_at = coalesce(confirmed_at, now()) where id = ${readerId(token)} returning book`;
  return row ?? null;
}

export async function confirmedBook(token) {
  const [row] = await db()`select book from book_readers where id = ${readerId(token)} and confirmed_at is not null`;
  return row ?? null;
}

export async function readersCsv() {
  const rows = await db()`
    select email, string_agg(book, ' ' order by book) as books,
      to_char(min(confirmed_at) at time zone 'UTC', 'YYYY-MM-DD') as confirmed_on
    from book_readers where confirmed_at is not null group by email order by min(id)`;
  return ["email,books,confirmed_on", ...rows.map((row) => `${row.email},${row.books},${row.confirmed_on}`), ""].join("\n");
}
