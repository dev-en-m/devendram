import { db } from "./db.js";

export const COLUMNS = ["ideas", "todo", "doing", "done"];

export const LIMITS = { title: 300, note: 2000, tags: 10, tag: 40, bulk: 50 };

export async function ensureBoardSchema() {
  await db()`
    create table if not exists board_cards (
      id serial primary key,
      col text not null check (col in ('ideas', 'todo', 'doing', 'done')),
      position integer not null,
      title text not null,
      note text not null default '',
      tags text[] not null default '{}',
      created_at timestamptz not null default now()
    )`;
}

export function listCards() {
  return db()`
    select id, col, title, note, tags, created_at from board_cards
    order by array_position(${COLUMNS}::text[], col), position, id`;
}

export async function moveCard(id, col, index) {
  return db().begin(async (tx) => {
    const [card] = await tx`select id from board_cards where id = ${id} for update`;
    if (!card) return null;
    const ids = (await tx`select id from board_cards where col = ${col} and id <> ${id} order by position, id`).map(
      (row) => row.id
    );
    ids.splice(Math.min(index, ids.length), 0, id);
    await tx`
      update board_cards set col = ${col}, position = ordered.position
      from (select * from unnest(${ids}::int[]) with ordinality as t(id, position)) as ordered
      where board_cards.id = ordered.id`;
    const [row] = await tx`select id, col, title, note, tags, created_at from board_cards where id = ${id}`;
    return row;
  });
}

export async function createCard({ col, title, note = "", tags = [], index }) {
  const [{ position }] = await db()`select coalesce(max(position), 0) + 1 as position from board_cards where col = ${col}`;
  const [row] = await db()`
    insert into board_cards (col, position, title, note, tags) values (${col}, ${position}, ${title}, ${note}, ${tags})
    returning id, col, title, note, tags, created_at`;
  return index === undefined ? row : moveCard(row.id, col, index);
}

export function createCards(cards) {
  return db().begin(async (tx) => {
    const rows = [];
    for (const { col, title, note = "", tags = [] } of cards) {
      const [{ position }] = await tx`select coalesce(max(position), 0) + 1 as position from board_cards where col = ${col}`;
      const [row] = await tx`
        insert into board_cards (col, position, title, note, tags) values (${col}, ${position}, ${title}, ${note}, ${tags})
        returning id, col, title, note, tags, created_at`;
      rows.push(row);
    }
    return rows;
  });
}

export async function updateCard(id, { title, note, tags }) {
  const [row] = await db()`
    update board_cards set
      title = coalesce(${title ?? null}, title),
      note = coalesce(${note ?? null}, note),
      tags = coalesce(${tags ?? null}, tags)
    where id = ${id}
    returning id, col, title, note, tags, created_at`;
  return row ?? null;
}

export async function deleteCard(id) {
  return (await db()`delete from board_cards where id = ${id} returning id`).length > 0;
}
