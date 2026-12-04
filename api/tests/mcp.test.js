import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { db } from "../src/db.js";
import { ensureSchema } from "../src/bookmarks.js";
import { ensureEssaySchema } from "../src/essays.js";
import { ensureBoardSchema } from "../src/board.js";
import { tokenMatches } from "../src/auth.js";
import { start } from "../src/app.js";

let server;
let base;
let client;

beforeAll(async () => {
  await ensureSchema();
  await ensureEssaySchema();
  await ensureBoardSchema();
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
  client = new Client({ name: "test", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp/test-token`)));
});

afterAll(async () => {
  await client.close();
  server.close();
});

beforeEach(async () => {
  await db()`truncate bookmarks restart identity`;
  await db()`truncate essays restart identity`;
  await db()`truncate board_cards restart identity`;
});

const run = async (name, args = {}) => {
  const result = await client.callTool({ name, arguments: args });
  const text = result.content[0].text;
  return { error: Boolean(result.isError), data: result.isError ? text : JSON.parse(text) };
};

describe("tokenMatches", () => {
  test("accepts only the right token", () => {
    expect(tokenMatches("test-token")).toBe(true);
    expect(tokenMatches("nope")).toBe(false);
    expect(tokenMatches(undefined)).toBe(false);
  });
});

describe("mcp access", () => {
  const post = (path, headers = {}) =>
    fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });

  test("refuses a missing or wrong key", async () => {
    expect((await post("/mcp")).status).toBe(401);
    expect((await post("/mcp/wrong")).status).toBe(401);
  });

  test("accepts the key in the path or as a bearer token", async () => {
    expect((await post("/mcp/test-token")).status).toBe(200);
    expect((await post("/mcp", { authorization: "Bearer test-token" })).status).toBe(200);
  });

  test("refuses a method other than POST", async () => {
    const res = await fetch(`${base}/mcp/test-token`);
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
  });

  test("lists all tools", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "add_card",
      "add_cards",
      "add_gem",
      "create_essay",
      "delete_card",
      "delete_essay",
      "delete_gem",
      "get_essay",
      "list_cards",
      "list_essays",
      "list_gems",
      "move_card",
      "publish_essay",
      "set_gem_public",
      "share_gem",
      "stop_sharing_gem",
      "unpublish_essay",
      "update_card",
      "update_essay",
    ]);
  });
});

describe("essay tools", () => {
  test("creates, reads, lists, and updates an essay", async () => {
    const created = (await run("create_essay", { title: "Hello World", body: "Text" })).data;
    expect(created).toMatchObject({ slug: "hello-world", body: "Text", published_at: null });
    expect((await run("get_essay", { id: created.id })).data.body).toBe("Text");
    expect((await run("list_essays")).data.map((essay) => essay.slug)).toEqual(["hello-world"]);
    const updated = (await run("update_essay", { id: created.id, title: "New", slug: "new-slug" })).data;
    expect(updated).toMatchObject({ title: "New", slug: "new-slug", body: "Text" });
  });

  test("reports an unknown essay and a taken slug", async () => {
    expect(await run("get_essay", { id: 99 })).toEqual({ error: true, data: "not found" });
    expect(await run("update_essay", { id: 99, title: "A" })).toEqual({ error: true, data: "not found" });
    const a = (await run("create_essay", { title: "A", body: "x" })).data;
    await run("create_essay", { title: "B", body: "x", slug: "taken" });
    expect(await run("update_essay", { id: a.id, slug: "taken" })).toEqual({ error: true, data: "slug taken" });
  });

  test("refuses an invalid essay", async () => {
    await expect(client.callTool({ name: "create_essay", arguments: { title: "" } })).resolves.toMatchObject({
      isError: true,
    });
    await expect(
      client.callTool({ name: "create_essay", arguments: { title: "A", slug: "Bad Slug" } })
    ).resolves.toMatchObject({ isError: true });
  });

  test("publishes and unpublishes an essay", async () => {
    const essay = (await run("create_essay", { title: "A", body: "x" })).data;
    expect((await run("publish_essay", { id: essay.id })).data.published_at).not.toBeNull();
    expect((await run("unpublish_essay", { id: essay.id })).data.published_at).toBeNull();
  });

  test("refuses to publish an empty or unknown essay", async () => {
    const empty = (await run("create_essay", { title: "A" })).data;
    expect(await run("publish_essay", { id: empty.id })).toEqual({ error: true, data: "write some text first" });
    expect(await run("publish_essay", { id: 99 })).toEqual({ error: true, data: "not found" });
    expect(await run("unpublish_essay", { id: 99 })).toEqual({ error: true, data: "not found" });
  });

  test("deletes an essay", async () => {
    const essay = (await run("create_essay", { title: "A", body: "x" })).data;
    expect((await run("delete_essay", { id: essay.id })).data).toEqual({ ok: true });
    expect(await run("delete_essay", { id: essay.id })).toEqual({ error: true, data: "not found" });
  });
});

describe("gem tools", () => {
  test("adds and lists gems, with private ones", async () => {
    const gem = (await run("add_gem", { url: "https://example.com/a?utm_source=x", title: "A", source: "x" })).data;
    expect(gem).toMatchObject({ url: "https://example.com/a", title: "A", source: "x", is_public: false });
    expect((await run("list_gems")).data).toHaveLength(1);
  });

  test("keeps a past created_at date", async () => {
    const gem = (await run("add_gem", { url: "https://example.com/a", created_at: "2020-01-02T00:00:00Z" })).data;
    expect(gem.created_at).toBe("2020-01-02T00:00:00.000Z");
  });

  test("refuses an invalid url or date", async () => {
    expect(await run("add_gem", { url: "nope" })).toEqual({ error: true, data: "invalid gem" });
    expect(await run("add_gem", { url: "https://example.com", created_at: "not a date" })).toEqual({
      error: true,
      data: "invalid gem",
    });
  });

  test("makes a gem public or private", async () => {
    const gem = (await run("add_gem", { url: "https://example.com/a" })).data;
    expect((await run("set_gem_public", { id: gem.id, is_public: true })).data.is_public).toBe(true);
    expect(await run("set_gem_public", { id: 99, is_public: true })).toEqual({ error: true, data: "not found" });
  });

  test("shares a gem and stops sharing", async () => {
    const gem = (await run("add_gem", { url: "https://example.com/a" })).data;
    const share = (await run("share_gem", { id: gem.id })).data;
    expect(share.link).toBe(`https://devendram.com/gems/${share.share_id}`);
    expect((await run("list_gems")).data[0].share_id).toBe(share.share_id);
    expect((await run("stop_sharing_gem", { id: gem.id })).data).toEqual({ ok: true });
    expect((await run("list_gems")).data[0].share_id).toBeNull();
    expect(await run("share_gem", { id: 99 })).toEqual({ error: true, data: "not found" });
    expect(await run("stop_sharing_gem", { id: 99 })).toEqual({ error: true, data: "not found" });
  });

  test("deletes a gem", async () => {
    const gem = (await run("add_gem", { url: "https://example.com/a" })).data;
    expect((await run("delete_gem", { id: gem.id })).data).toEqual({ ok: true });
    expect(await run("delete_gem", { id: gem.id })).toEqual({ error: true, data: "not found" });
  });
});

describe("board tools", () => {
  const titles = async (col) => (await run("list_cards")).data.filter((c) => c.col === col).map((c) => c.title);
  const refused = (name, args) => client.callTool({ name, arguments: args });

  test("adds, lists, and updates a card", async () => {
    const card = (await run("add_card", { col: "todo", title: "A", note: "n", tags: ["x"] })).data;
    expect(card).toMatchObject({ col: "todo", title: "A", note: "n", tags: ["x"] });
    expect((await run("list_cards")).data).toHaveLength(1);
    const updated = (await run("update_card", { id: card.id, title: "B" })).data;
    expect(updated).toMatchObject({ title: "B", note: "n", tags: ["x"] });
  });

  test("adds a card at an index", async () => {
    await run("add_card", { col: "todo", title: "A" });
    await run("add_card", { col: "todo", title: "B", index: 0 });
    expect(await titles("todo")).toEqual(["B", "A"]);
  });

  test("adds many cards in order, to the end of each column", async () => {
    await run("add_card", { col: "todo", title: "First" });
    const result = await run("add_cards", {
      cards: [
        { col: "todo", title: "A" },
        { col: "ideas", title: "B", note: "n", tags: ["t"] },
        { col: "todo", title: "C" },
      ],
    });
    expect(result.data.map((c) => c.title)).toEqual(["A", "B", "C"]);
    expect(await titles("todo")).toEqual(["First", "A", "C"]);
    expect(await titles("ideas")).toEqual(["B"]);
  });

  test("saves no card when one card in a bulk add is invalid", async () => {
    for (const cards of [[], Array(51).fill({ col: "todo", title: "A" }), [{ col: "todo", title: "A" }, { col: "nope", title: "B" }]]) {
      expect(await refused("add_cards", { cards })).toMatchObject({ isError: true });
    }
    expect((await run("list_cards")).data).toEqual([]);
  });

  test("moves a card, to the end when no index is given", async () => {
    const a = (await run("add_card", { col: "todo", title: "A" })).data;
    await run("add_card", { col: "doing", title: "B" });
    expect((await run("move_card", { id: a.id, col: "doing" })).data.col).toBe("doing");
    expect(await titles("doing")).toEqual(["B", "A"]);
    await run("move_card", { id: a.id, col: "doing", index: 0 });
    expect(await titles("doing")).toEqual(["A", "B"]);
  });

  test("deletes a card", async () => {
    const card = (await run("add_card", { col: "done", title: "A" })).data;
    expect((await run("delete_card", { id: card.id })).data).toEqual({ ok: true });
    expect(await run("delete_card", { id: card.id })).toEqual({ error: true, data: "not found" });
  });

  test("reports an unknown card", async () => {
    expect(await run("update_card", { id: 99, title: "A" })).toEqual({ error: true, data: "not found" });
    expect(await run("move_card", { id: 99, col: "done" })).toEqual({ error: true, data: "not found" });
  });

  test("refuses an invalid card", async () => {
    for (const args of [
      { col: "nope", title: "A" },
      { col: "todo", title: " " },
      { col: "todo", title: "x".repeat(301) },
      { col: "todo", title: "A", note: "x".repeat(2001) },
      { col: "todo", title: "A", tags: Array(11).fill("a") },
      { col: "todo", title: "A", tags: ["x".repeat(41)] },
      { col: "todo", title: "A", index: -1 },
    ]) {
      expect(await refused("add_card", args)).toMatchObject({ isError: true });
    }
    expect(await refused("move_card", { id: 1, col: "nope" })).toMatchObject({ isError: true });
  });
});
