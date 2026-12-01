import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import { ensureSchema } from "../src/bookmarks.js";
import { isOwner } from "../src/auth.js";
import { start } from "../src/app.js";

let server;
let base;

beforeAll(async () => {
  await ensureSchema();
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
});

afterAll(() => server.close());

beforeEach(async () => {
  await db()`truncate bookmarks restart identity`;
});

const auth = { authorization: "Bearer test-token" };
const call = (path, { method = "GET", headers = {}, body, raw } = {}) =>
  fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
const save = async (data) => (await call("/api/bookmarks", { method: "POST", headers: auth, body: data })).json();

describe("isOwner", () => {
  test("accepts only the right bearer token", () => {
    const req = (value) => ({ headers: { authorization: value } });
    expect(isOwner(req("Bearer test-token"))).toBe(true);
    expect(isOwner(req("Bearer nope"))).toBe(false);
    expect(isOwner({ headers: {} })).toBe(false);
  });
  test("rejects everything when no token is configured", () => {
    const saved = process.env.API_TOKEN;
    delete process.env.API_TOKEN;
    expect(isOwner({ headers: { authorization: "Bearer " } })).toBe(false);
    process.env.API_TOKEN = saved;
  });
});

describe("health and CORS", () => {
  test("health answers ok", async () => {
    expect((await call("/health")).status).toBe(200);
  });
  test("an allowed origin gets CORS headers and a preflight answer", async () => {
    const res = await call("/api/bookmarks", { method: "OPTIONS", headers: { origin: "https://site.test" } });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://site.test");
    expect(res.headers.get("access-control-allow-headers")).toContain("authorization");
  });
  test("an unknown origin gets no CORS headers", async () => {
    const res = await call("/health", { headers: { origin: "https://evil.test" } });
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("POST /api/bookmarks", () => {
  test("needs the token", async () => {
    expect((await call("/api/bookmarks", { method: "POST", body: { url: "https://a.com" } })).status).toBe(401);
  });
  test("saves a private bookmark", async () => {
    const res = await call("/api/bookmarks", {
      method: "POST",
      headers: auth,
      body: { url: "https://a.com/x", title: "T", source: "x" },
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ url: "https://a.com/x", title: "T", source: "x", is_public: false });
  });
  test("rejects a bad url, a missing url, a bad body, and an unknown source", async () => {
    const post = (opts) => call("/api/bookmarks", { method: "POST", headers: auth, ...opts });
    expect((await post({ body: { url: "nope" } })).status).toBe(400);
    expect((await post({ body: {} })).status).toBe(400);
    expect((await post({ raw: "{" })).status).toBe(400);
    expect((await post({ body: { url: "https://a.com", source: "evil" } })).status).toBe(400);
  });
});

describe("GET /api/bookmarks", () => {
  test("visitors see public items, the owner sees all, a bad token is refused", async () => {
    await save({ url: "https://a.com/1" });
    const second = await save({ url: "https://a.com/2" });
    await call(`/api/bookmarks/${second.id}`, { method: "PATCH", headers: auth, body: { is_public: true } });
    const visitor = await (await call("/api/bookmarks")).json();
    expect(visitor.map((r) => r.url)).toEqual(["https://a.com/2"]);
    expect(await (await call("/api/bookmarks", { headers: auth })).json()).toHaveLength(2);
    expect((await call("/api/bookmarks", { headers: { authorization: "Bearer bad" } })).status).toBe(401);
  });
});

describe("/api/bookmarks/:id", () => {
  test("PATCH and DELETE need the token", async () => {
    expect((await call("/api/bookmarks/1", { method: "PATCH", body: { is_public: true } })).status).toBe(401);
    expect((await call("/api/bookmarks/1", { method: "DELETE" })).status).toBe(401);
  });
  test("PATCH validates the body and the id", async () => {
    const row = await save({ url: "https://a.com" });
    const patch = (id, opts) => call(`/api/bookmarks/${id}`, { method: "PATCH", headers: auth, ...opts });
    expect((await patch(row.id, { body: { is_public: "yes" } })).status).toBe(400);
    expect((await patch("abc", { body: { is_public: true } })).status).toBe(400);
    expect((await patch(9999, { body: { is_public: true } })).status).toBe(404);
    expect((await patch(row.id, { raw: "{" })).status).toBe(400);
    expect((await patch(row.id, { body: { is_public: true } })).status).toBe(200);
  });
  test("DELETE removes the row, then returns 404", async () => {
    const row = await save({ url: "https://a.com" });
    const del = (id) => call(`/api/bookmarks/${id}`, { method: "DELETE", headers: auth });
    expect((await del(row.id)).status).toBe(204);
    expect((await del(row.id)).status).toBe(404);
    expect((await del("abc")).status).toBe(400);
  });
});

describe("dates on POST", () => {
  test("saves the date from the caller and rejects a bad date", async () => {
    const ok = await call("/api/bookmarks", {
      method: "POST",
      headers: auth,
      body: { url: "https://a.com/old", created_at: "2020-05-05T00:00:00Z" },
    });
    expect((await ok.json()).created_at).toBe("2020-05-05T00:00:00.000Z");
    const bad = await call("/api/bookmarks", { method: "POST", headers: auth, body: { url: "https://a.com/b", created_at: "nope" } });
    expect(bad.status).toBe(400);
  });
});

describe("POST /api/bookmarks/import", () => {
  const post = (opts) => call("/api/bookmarks/import", { method: "POST", headers: auth, ...opts });
  test("needs the token", async () => {
    expect((await call("/api/bookmarks/import", { method: "POST", body: { items: [] } })).status).toBe(401);
  });
  test("saves a batch and reports the counts", async () => {
    const res = await post({ body: { items: [{ url: "https://a.com/1" }, { url: "nope" }] } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ saved: 1, skipped: 1 });
  });
  test("rejects a body without items, or with too many", async () => {
    expect((await post({ body: {} })).status).toBe(400);
    expect((await post({ body: { items: "x" } })).status).toBe(400);
    const many = Array.from({ length: 501 }, (_, i) => ({ url: `https://a.com/${i}` }));
    expect((await post({ body: { items: many } })).status).toBe(400);
    expect((await post({ raw: "{" })).status).toBe(400);
  });
  test("accepts 500 items with long titles", async () => {
    const items = Array.from({ length: 500 }, (_, i) => ({ url: `https://a.com/${i}`, title: "t".repeat(300) }));
    expect(await (await post({ body: { items } })).json()).toEqual({ saved: 500, skipped: 0 });
  });
});

describe("server entry", () => {
  test("starts a server on the PORT env value", async () => {
    const { server: entry } = await import("../src/server.js");
    expect(entry.listening).toBe(true);
    entry.close();
  });
});
