import { db } from "./db.js";
import { slugify } from "./essay-text.js";

const PART = 1024 * 1024;
const fields = () => db()`id, slug, title, summary, pages, pdf is not null as has_pdf, published_at, updated_at`;

export async function ensureBookSchema() {
  await db()`
    create table if not exists books (
      id serial primary key,
      slug text not null unique,
      title text not null,
      summary text not null default '',
      pages integer,
      pdf bytea,
      pdf_at timestamptz,
      cover bytea,
      published_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`;
  await db()`alter table books alter column pdf set storage external`;
}

export function listBooks({ drafts }) {
  return db()`
    select ${fields()} from books where ${drafts} or published_at is not null
    order by coalesce(published_at, updated_at) desc, id desc`;
}

export async function createBook({ title, summary = "", slug = slugify(title) }) {
  const [row] = await db()`
    insert into books (slug, title, summary) values (${slug}, ${title}, ${summary})
    on conflict (slug) do nothing returning ${fields()}`;
  return row;
}

const change = async (id, values) => (await db()`update books set ${values} where id = ${id} returning ${fields()}`)[0];

export const updateBook = (id, { title, summary }) =>
  change(id, db()`
    title = coalesce(${title ?? null}, title), summary = coalesce(${summary ?? null}, summary), updated_at = now()`);

export const savePdf = (id, pdf, pages) =>
  change(id, db()`pdf = ${pdf}, pdf_at = clock_timestamp(), pages = ${pages}, updated_at = now()`);

export const saveCover = (id, cover) => change(id, db()`cover = ${cover}, updated_at = now()`);

export const unpublishBook = (id) => change(id, db()`published_at = null`);

export const publishBook = (id) =>
  change(id, db()`
    published_at = case when pdf is not null and cover is not null and summary <> ''
      then coalesce(published_at, now()) end`);

export async function deleteBook(id) {
  return (await db()`delete from books where id = ${id} returning id`).length > 0;
}

export async function getCover(slug) {
  const [row] = await db()`select cover from books where slug = ${slug} and published_at is not null`;
  return row?.cover;
}

export async function findPublished(slug) {
  const [row] = await db()`
    select id, slug, title, octet_length(pdf) as size, pdf_at::text as version
    from books where slug = ${slug} and published_at is not null`;
  return row;
}

export async function* pdfParts({ id, size, version }) {
  for (let from = 1; from <= size; from += PART) {
    const [row] = await db()`
      select substring(pdf from ${from}::int for ${PART}::int) as part from books
      where id = ${id} and pdf_at::text = ${version}`;
    if (!row) throw new Error("pdf changed");
    yield row.part;
  }
}
