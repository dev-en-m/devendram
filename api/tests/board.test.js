import { beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import { COLUMNS, createCard, createCards, deleteCard, ensureBoardSchema, listCards, moveCard, updateCard } from "../src/board.js";

beforeAll(ensureBoardSchema);
beforeEach(async () => {
  await db()`truncate board_cards restart identity`;
});

const titles = async (col) => (await listCards()).filter((c) => c.col === col).map((c) => c.title);

describe("board cards", () => {
  test("has four columns", () => {
    expect(COLUMNS).toEqual(["ideas", "todo", "doing", "done"]);
  });

  test("creates a card at the end of its column with defaults", async () => {
    const a = await createCard({ col: "todo", title: "A" });
    await createCard({ col: "todo", title: "B", note: "n", tags: ["x", "y"] });
    expect(a).toMatchObject({ col: "todo", title: "A", note: "", tags: [] });
    expect(await titles("todo")).toEqual(["A", "B"]);
    expect((await listCards())[1]).toMatchObject({ note: "n", tags: ["x", "y"] });
  });

  test("creates a card at a given index", async () => {
    await createCard({ col: "todo", title: "A" });
    await createCard({ col: "todo", title: "B" });
    await createCard({ col: "todo", title: "C", index: 1 });
    expect(await titles("todo")).toEqual(["A", "C", "B"]);
  });

  test("creates many cards in order, in one call", async () => {
    await createCard({ col: "todo", title: "First" });
    const rows = await createCards([
      { col: "todo", title: "A", note: "n", tags: ["t"] },
      { col: "done", title: "B" },
      { col: "todo", title: "C" },
    ]);
    expect(rows.map((r) => r.title)).toEqual(["A", "B", "C"]);
    expect(rows[0]).toMatchObject({ note: "n", tags: ["t"] });
    expect(rows[1]).toMatchObject({ note: "", tags: [] });
    expect(await titles("todo")).toEqual(["First", "A", "C"]);
    expect(await createCards([])).toEqual([]);
  });

  test("saves no card when one insert fails", async () => {
    await expect(createCards([{ col: "todo", title: "A" }, { col: "nope", title: "B" }])).rejects.toThrow();
    expect(await listCards()).toEqual([]);
  });

  test("updates fields and keeps the others", async () => {
    const card = await createCard({ col: "ideas", title: "A", note: "n" });
    const updated = await updateCard(card.id, { title: "B", tags: ["t"] });
    expect(updated).toMatchObject({ title: "B", note: "n", tags: ["t"], col: "ideas" });
    expect((await updateCard(card.id, {})).title).toBe("B");
    expect(await updateCard(9999, { title: "C" })).toBeNull();
  });

  test("moves a card inside a column", async () => {
    const [a, , c] = [
      await createCard({ col: "todo", title: "A" }),
      await createCard({ col: "todo", title: "B" }),
      await createCard({ col: "todo", title: "C" }),
    ];
    await moveCard(c.id, "todo", 0);
    expect(await titles("todo")).toEqual(["C", "A", "B"]);
    await moveCard(a.id, "todo", 99);
    expect(await titles("todo")).toEqual(["C", "B", "A"]);
  });

  test("moves a card to another column", async () => {
    const a = await createCard({ col: "todo", title: "A" });
    await createCard({ col: "doing", title: "B" });
    const moved = await moveCard(a.id, "doing", 0);
    expect(moved).toMatchObject({ col: "doing" });
    expect(await titles("doing")).toEqual(["A", "B"]);
    expect(await titles("todo")).toEqual([]);
    expect(await moveCard(9999, "done", 0)).toBeNull();
  });

  test("deletes a card", async () => {
    const card = await createCard({ col: "done", title: "A" });
    expect(await deleteCard(card.id)).toBe(true);
    expect(await deleteCard(card.id)).toBe(false);
    expect(await listCards()).toEqual([]);
  });

  test("lists cards by column order, then position", async () => {
    await createCard({ col: "done", title: "D" });
    await createCard({ col: "ideas", title: "I" });
    await createCard({ col: "doing", title: "G" });
    expect((await listCards()).map((c) => c.title)).toEqual(["I", "G", "D"]);
  });
});
