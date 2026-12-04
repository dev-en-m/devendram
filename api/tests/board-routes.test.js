import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import { ensureSchema } from "../src/bookmarks.js";
import { ensureEssaySchema } from "../src/essays.js";
import { ensureBoardSchema } from "../src/board.js";
import { start } from "../src/app.js";

let server;
let base;

beforeAll(async () => {
  await ensureSchema();
  await ensureEssaySchema();
  await ensureBoardSchema();
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
});
afterAll(() => server.close());
beforeEach(async () => {
  await db()`truncate board_cards restart identity`;
});

const auth = { authorization: "Bearer test-token" };
const send = (path, { method = "GET", headers = auth, body, raw } = {}) =>
  fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
const create = async (data = { col: "todo", title: "First" }) => (await send("/api/board", { method: "POST", body: data })).json();

describe("board endpoints", () => {
  test("every endpoint needs the token", async () => {
    for (const [method, path] of [
      ["GET", "/api/board"],
      ["POST", "/api/board"],
      ["PATCH", "/api/board/1"],
      ["PATCH", "/api/board/1/move"],
      ["DELETE", "/api/board/1"],
    ]) {
      expect((await send(path, { method, headers: {} })).status).toBe(401);
    }
  });

  test("creates and lists cards", async () => {
    const res = await send("/api/board", { method: "POST", body: { col: "ideas", title: " Hi ", note: "n", tags: ["a"] } });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ col: "ideas", title: "Hi", note: "n", tags: ["a"] });
    await create();
    expect((await (await send("/api/board")).json()).map((c) => c.title)).toEqual(["Hi", "First"]);
  });

  test("creates a card at an index", async () => {
    await create();
    await create({ col: "todo", title: "Second", index: 0 });
    expect((await (await send("/api/board")).json()).map((c) => c.title)).toEqual(["Second", "First"]);
  });

  test("refuses bad input when creating", async () => {
    const post = (body, raw) => send("/api/board", { method: "POST", body, raw });
    for (const bad of [
      {},
      { col: "nope", title: "T" },
      { col: "todo" },
      { col: "todo", title: "  " },
      { col: "todo", title: "x".repeat(301) },
      { col: "todo", title: "T", note: 5 },
      { col: "todo", title: "T", note: "x".repeat(2001) },
      { col: "todo", title: "T", tags: "a" },
      { col: "todo", title: "T", tags: [5] },
      { col: "todo", title: "T", tags: ["x".repeat(41)] },
      { col: "todo", title: "T", tags: Array(11).fill("a") },
      { col: "todo", title: "T", index: -1 },
      { col: "todo", title: "T", index: 1.5 },
    ]) {
      expect((await post(bad)).status).toBe(400);
    }
    expect((await post(undefined, "{")).status).toBe(400);
  });

  test("updates a card and validates the fields", async () => {
    const card = await create();
    const patch = (body, id = card.id) => send(`/api/board/${id}`, { method: "PATCH", body });
    expect(await (await patch({ title: "New", note: "n", tags: ["t"] })).json()).toMatchObject({ title: "New", note: "n", tags: ["t"] });
    expect((await patch({})).status).toBe(200);
    expect((await patch({ title: "" })).status).toBe(400);
    expect((await patch({ title: "x" }, 9999)).status).toBe(404);
    expect((await patch({ title: "x" }, "abc")).status).toBe(400);
  });

  test("moves a card", async () => {
    const a = await create();
    await create({ col: "done", title: "B" });
    const move = (body, id = a.id) => send(`/api/board/${id}/move`, { method: "PATCH", body });
    expect(await (await move({ col: "done", index: 0 })).json()).toMatchObject({ col: "done" });
    expect((await (await send("/api/board")).json()).map((c) => c.title)).toEqual(["First", "B"]);
    expect((await move({ col: "nope", index: 0 })).status).toBe(400);
    expect((await move({ col: "done", index: -1 })).status).toBe(400);
    expect((await move({ col: "done" })).status).toBe(400);
    expect((await move({ col: "done", index: 0 }, 9999)).status).toBe(404);
    expect((await move({ col: "done", index: 0 }, "abc")).status).toBe(400);
  });

  test("deletes a card", async () => {
    const card = await create();
    expect((await send(`/api/board/${card.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await send(`/api/board/${card.id}`, { method: "DELETE" })).status).toBe(404);
    expect((await send("/api/board/abc", { method: "DELETE" })).status).toBe(400);
  });
});
