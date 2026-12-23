import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import { HOURLY_LIMIT } from "../src/book-readers.js";
import { start } from "../src/app.js";

let server;
let base;

beforeAll(async () => {
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
});
afterAll(() => server.close());
beforeEach(async () => {
  await db()`truncate book_readers restart identity`;
});

const post = (body, raw) =>
  fetch(`${base}/api/books/readers`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://site.test" },
    body: raw ?? JSON.stringify(body),
  });
const rows = () => db()`select email, book from book_readers order by id`;

describe("saving a reader", () => {
  test("saves the email in lower case and the book, without a token", async () => {
    const res = await post({ email: " Asha.K+books@Example.co.in ", book: "lead-flow" });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://site.test");
    expect([...(await rows())]).toEqual([{ email: "asha.k+books@example.co.in", book: "lead-flow" }]);
  });

  test("gives the same answer for a repeat and keeps one row for each book", async () => {
    expect((await post({ email: "a@example.com", book: "one" })).status).toBe(204);
    expect((await post({ email: "A@example.com", book: "one" })).status).toBe(204);
    expect((await post({ email: "a@example.com", book: "two" })).status).toBe(204);
    expect((await rows()).map((row) => row.book)).toEqual(["one", "two"]);
  });

  test("refuses bad input", async () => {
    for (const email of [undefined, 5, "", "a", "a@b", "a b@example.com", "=1+1@example.com", 'a,"b@example.com', "a@example.com\nb", `${"a".repeat(250)}@example.com`]) {
      expect((await post({ email, book: "one" })).status).toBe(400);
    }
    for (const book of [undefined, 5, "", "Not A Slug", "../one", "a".repeat(81)]) {
      expect((await post({ email: "a@example.com", book })).status).toBe(400);
    }
    expect((await post(null, "{")).status).toBe(400);
    expect((await fetch(`${base}/api/books/readers`, { method: "POST" })).status).toBe(400);
    expect(await rows()).toHaveLength(0);
  });

  test("stops at the hourly limit, and starts again after one hour", async () => {
    await db()`insert into book_readers (email, book) select 'r' || n || '@example.com', 'one' from generate_series(1, ${HOURLY_LIMIT}::int) as n`;
    expect((await post({ email: "late@example.com", book: "one" })).status).toBe(429);
    expect(await rows()).toHaveLength(HOURLY_LIMIT);
    await db()`update book_readers set created_at = now() - interval '61 minutes'`;
    expect((await post({ email: "late@example.com", book: "one" })).status).toBe(204);
  });
});

describe("exporting the readers", () => {
  const get = (headers) => fetch(`${base}/api/books/readers`, { headers });

  test("needs the token", async () => {
    expect((await get({})).status).toBe(401);
    expect((await get({ authorization: "Bearer wrong" })).status).toBe(401);
  });

  test("gives a CSV file with one line for each email", async () => {
    await post({ email: "a@example.com", book: "two" });
    await post({ email: "b@example.com", book: "one" });
    await post({ email: "a@example.com", book: "one" });
    await db()`update book_readers set created_at = '2026-12-01T10:00:00Z'`;
    const res = await get({ authorization: "Bearer test-token" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toBe("attachment; filename=book-readers.csv");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toBe("email,books,first_seen\na@example.com,one two,2026-12-01\nb@example.com,one,2026-12-01\n");
  });
});
