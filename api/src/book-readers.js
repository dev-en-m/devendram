import { db } from "./db.js";

export const HOURLY_LIMIT = 200;

const EMAIL = /^[a-z0-9_][a-z0-9._%+'-]*@(?:[a-z0-9-]+\.)+[a-z]{2,}$/;
const BOOK = /^[a-z0-9-]{1,80}$/;

export async function ensureBookReaderSchema() {
  await db()`
    create table if not exists book_readers (
      id serial primary key,
      email text not null,
      book text not null,
      created_at timestamptz not null default now(),
      unique (email, book)
    )`;
}

export function readReader(input) {
  const { email, book } = input ?? {};
  if (typeof email !== "string" || typeof book !== "string") return null;
  const address = email.trim().toLowerCase();
  if (address.length > 254 || !EMAIL.test(address) || !BOOK.test(book)) return null;
  return { email: address, book };
}

export async function saveReader({ email, book }) {
  const [{ recent }] = await db()`
    select count(*)::int as recent from book_readers where created_at > now() - interval '1 hour'`;
  if (recent >= HOURLY_LIMIT) return false;
  await db()`insert into book_readers (email, book) values (${email}, ${book}) on conflict do nothing`;
  return true;
}

export async function readersCsv() {
  const rows = await db()`
    select email, string_agg(book, ' ' order by book) as books,
      to_char(min(created_at) at time zone 'UTC', 'YYYY-MM-DD') as first_seen
    from book_readers group by email order by min(id)`;
  return ["email,books,first_seen", ...rows.map((row) => `${row.email},${row.books},${row.first_seen}`), ""].join("\n");
}
