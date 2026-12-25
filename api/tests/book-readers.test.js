import { afterAll, beforeAll, beforeEach, describe, expect, mock, setSystemTime, spyOn, test } from "bun:test";
import { promises as dns } from "node:dns";
import { db } from "../src/db.js";
import { confirmToken, LIMITS } from "../src/book-readers.js";
import { start } from "../src/app.js";

const HOUR = 3600000;
const realFetch = globalThis.fetch;
let server;
let base;
let mails;
let answers;
let mx;
let logged;
let visitor = 0;

beforeAll(async () => {
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
  mx = spyOn(dns, "resolveMx");
  logged = spyOn(console, "error").mockImplementation(() => {});
  globalThis.fetch = (url, init) => {
    if (!String(url).startsWith("https://api.resend.com")) return realFetch(url, init);
    mails.push({ url, headers: init.headers, ...JSON.parse(init.body) });
    const answer = answers.shift() ?? 200;
    return answer === "offline" ? Promise.reject(new Error("offline")) : Promise.resolve(new Response("{}", { status: answer }));
  };
});
afterAll(() => {
  globalThis.fetch = realFetch;
  mock.restore();
  server.close();
});
beforeEach(async () => {
  mails = [];
  answers = [];
  logged.mockClear();
  mx.mockReset();
  mx.mockImplementation(async () => [{ priority: 1, exchange: "mx.example.com" }]);
  process.env.RESEND_API_KEY = "test-key";
  process.env.API_TOKEN = "test-token";
  await db()`truncate books, book_readers, book_emails restart identity`;
  await db()`
    insert into books (slug, title, summary, pages, pdf, cover, published_at)
    select slug, 'Lead Flow', 'Text', 1, '%PDF-', 'x', now() from unnest(${["lead-flow", "one", "book-0", "book-1", "book-2"]}::text[]) as slug`;
});

const send = (path, body, { ip = `10.0.0.${++visitor}`, raw } = {}) =>
  realFetch(`${base}/api/books/readers${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://site.test", "x-real-ip": ip },
    body: raw ?? JSON.stringify(body),
  });
const ask = (email = "a@example.com", book = "lead-flow", options) => send("", { email, book }, options);
const confirm = (token) => send("/confirm", { token });
const tokenOf = (mail) => mail.text.match(/confirm\.html#(\S+)/)[1];
const rows = async () => [...(await db()`select email, book, confirmed_at is not null as confirmed from book_readers order by id`)];

describe("asking for a book", () => {
  test("saves the reader as not confirmed and sends one email with a link", async () => {
    const res = await ask(" Asha.K+books@Example.co.in ");
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://site.test");
    expect(await rows()).toEqual([{ email: "asha.k+books@example.co.in", book: "lead-flow", confirmed: false }]);
    expect(mx).toHaveBeenCalledWith("example.co.in");
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      url: "https://api.resend.com/emails",
      from: "Devendra Mulewa <books@mail.devendram.com>",
      to: ["asha.k+books@example.co.in"],
      subject: "Your book from devendram.com",
    });
    expect(mails[0].headers.authorization).toBe("Bearer test-key");
    expect(mails[0].headers["idempotency-key"]).toMatch(/^book-email-/);
    expect(mails[0].text).toContain("https://devendram.com/books/confirm.html#");
    expect(mails[0].text).not.toContain("lead-flow");
  });

  test("sends the same link as text and as HTML, and the HTML loads nothing from the internet", async () => {
    await ask();
    const { html, text } = mails[0];
    const link = `https://devendram.com/books/confirm.html#${tokenOf(mails[0])}`;
    expect(html.match(/href="([^"]+)"/g)).toEqual([`href="${link}"`, `href="${link}"`, 'href="https://devendram.com"']);
    expect(html).toContain("Get the book");
    expect(html).not.toMatch(/<img|<script|<link|url\(|src=|lead-flow/);
    for (const words of ["You asked for the free book “Lead Flow” from devendram.com.", "works for 24 hours", "unsubscribe at any time", "If you did not ask for this, ignore this email."]) {
      expect(html).toContain(words);
      expect(text).toContain(words);
    }
  });

  test("keeps one row for a repeat, and sends a new link", async () => {
    expect((await ask()).status).toBe(204);
    expect((await ask("A@example.com")).status).toBe(204);
    expect(await rows()).toHaveLength(1);
    expect(mails).toHaveLength(2);
    expect(mails[0].headers["idempotency-key"]).not.toBe(mails[1].headers["idempotency-key"]);
  });

  test("refuses bad input", async () => {
    for (const email of [undefined, 5, "", "a", "a@b", "a b@example.com", "=1+1@example.com", 'a,"b@example.com', "a@example.com\nb", `${"a".repeat(250)}@example.com`]) {
      expect((await send("", { email, book: "one" })).status).toBe(400);
    }
    for (const book of [undefined, 5, "", "Not A Slug", "../one", "a".repeat(81)]) {
      expect((await send("", { email: "a@example.com", book })).status).toBe(400);
    }
    expect((await send("", null, { raw: "{" })).status).toBe(400);
    expect((await realFetch(`${base}/api/books/readers`, { method: "POST" })).status).toBe(400);
    expect(await rows()).toHaveLength(0);
    expect(mails).toHaveLength(0);
  });

  test("refuses a domain that cannot receive email", async () => {
    for (const code of ["ENOTFOUND", "ENODATA"]) {
      mx.mockImplementationOnce(async () => {
        throw Object.assign(new Error(code), { code });
      });
      expect((await ask()).status).toBe(400);
    }
    mx.mockImplementationOnce(async () => [{ priority: 0, exchange: "" }]);
    expect((await ask()).status).toBe(400);
    mx.mockImplementationOnce(async () => []);
    expect((await ask()).status).toBe(400);
    expect(await rows()).toHaveLength(0);
    expect(mails).toHaveLength(0);
  });

  test("accepts the domain when the DNS server fails or is slow", async () => {
    mx.mockImplementationOnce(async () => {
      throw Object.assign(new Error("fail"), { code: "ESERVFAIL" });
    });
    expect((await ask()).status).toBe(204);
    mx.mockImplementationOnce(() => new Promise(() => {}));
    expect((await ask("b@example.com")).status).toBe(204);
  });
});

describe("sending the email", () => {
  test("tries again one time with the same key after a temporary failure", async () => {
    for (const failure of ["offline", 500, 429]) {
      mails = [];
      answers = [failure];
      expect((await ask(`r${failure}@example.com`)).status).toBe(204);
      expect(mails).toHaveLength(2);
      expect(mails[0].headers["idempotency-key"]).toBe(mails[1].headers["idempotency-key"]);
    }
    expect(logged).not.toHaveBeenCalled();
  });

  test("answers 502 when the email does not go out, logs no address, and does not count it", async () => {
    answers = [403];
    expect((await ask()).status).toBe(502);
    expect(mails).toHaveLength(1);
    answers = ["offline", 500];
    expect((await ask()).status).toBe(502);
    expect(logged.mock.calls).toEqual([["book email failed", 403], ["book email failed", 500]]);
    expect(await db()`select id from book_emails`).toHaveLength(0);
  });

  test("answers 502 and sends nothing without a Resend key or an API token", async () => {
    delete process.env.RESEND_API_KEY;
    expect((await ask()).status).toBe(502);
    process.env.RESEND_API_KEY = "test-key";
    delete process.env.API_TOKEN;
    expect((await ask()).status).toBe(502);
    expect(mails).toHaveLength(0);
  });
});

describe("limits", () => {
  test("stops after a number of emails to one address in one day", async () => {
    for (let n = 0; n < LIMITS.address; n++) expect((await ask("a@example.com", `book-${n}`)).status).toBe(204);
    expect((await ask()).status).toBe(429);
    expect((await ask("b@example.com")).status).toBe(204);
    await db()`update book_emails set sent_at = now() - interval '25 hours'`;
    expect((await ask()).status).toBe(204);
    expect(await db()`select id from book_emails`).toHaveLength(1);
  });

  test("stops at the daily limit for all addresses, also for requests at the same time", async () => {
    await db()`insert into book_emails (id, email) select gen_random_uuid(), 'r' || n || '@example.com' from generate_series(1, ${LIMITS.day - 1}::int) as n`;
    const all = await Promise.all(["a", "b", "c"].map((name) => ask(`${name}@example.com`)));
    expect(all.map((res) => res.status).sort()).toEqual([204, 429, 429]);
    expect(mails).toHaveLength(1);
  });

  test("stops one visitor after a number of requests in one hour", async () => {
    const ip = "203.0.113.9";
    try {
      setSystemTime(new Date(Date.now() + 2 * HOUR));
      for (let n = 0; n < LIMITS.visitor; n++) expect((await ask(`v${n}@example.com`, "one", { ip })).status).toBe(204);
      expect((await ask("late@example.com", "one", { ip })).status).toBe(429);
      expect((await ask("late@example.com", "one", { ip: "203.0.113.10" })).status).toBe(204);
      setSystemTime(new Date(Date.now() + 2 * HOUR));
      expect((await ask("late@example.com", "one", { ip })).status).toBe(204);
    } finally {
      setSystemTime();
    }
  });

  test("removes readers who did not confirm in seven days", async () => {
    await db()`insert into book_readers (email, book, created_at, confirmed_at) values
      ('old@example.com', 'one', now() - interval '8 days', null),
      ('kept@example.com', 'one', now() - interval '8 days', now())`;
    await ask();
    expect((await rows()).map((row) => row.email)).toEqual(["kept@example.com", "a@example.com"]);
  });
});

describe("confirming", () => {
  test("the link confirms the reader and gives the book, also the second time", async () => {
    await ask();
    const token = tokenOf(mails[0]);
    for (let n = 0; n < 2; n++) {
      const res = await confirm(token);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ book: "lead-flow", title: "Lead Flow" });
    }
    expect(await rows()).toEqual([{ email: "a@example.com", book: "lead-flow", confirmed: true }]);
  });

  test("keeps the first confirmation date, and a repeat stays confirmed", async () => {
    await ask();
    await confirm(tokenOf(mails[0]));
    await db()`update book_readers set confirmed_at = '2026-12-01T10:00:00Z'`;
    await ask();
    await confirm(tokenOf(mails[1]));
    const [{ confirmed_at }] = await db()`select confirmed_at from book_readers`;
    expect(confirmed_at.toISOString()).toBe("2026-12-01T10:00:00.000Z");
  });

  test("refuses a link that is changed, too old, or for a removed reader", async () => {
    await ask();
    const token = tokenOf(mails[0]);
    const [id, expires, signature] = token.split(".");
    for (const bad of [undefined, 5, "", "a.b.c", `2.${expires}.${signature}`, `${id}.${Number(expires) + 1}.${signature}`, `${id}.${expires}.x`, `${token}.1`]) {
      expect((await confirm(bad)).status).toBe(400);
    }
    expect((await realFetch(`${base}/api/books/readers/confirm`, { method: "POST" })).status).toBe(400);
    expect((await confirm(confirmToken(1, Date.now() - 25 * HOUR))).status).toBe(400);
    delete process.env.API_TOKEN;
    expect((await confirm(token)).status).toBe(400);
    process.env.API_TOKEN = "test-token";
    expect((await rows())[0].confirmed).toBe(false);
    await db()`truncate book_readers`;
    expect((await confirm(token)).status).toBe(400);
  });
});

describe("exporting the readers", () => {
  const get = (headers) => realFetch(`${base}/api/books/readers`, { headers });

  test("needs the token", async () => {
    expect((await get({})).status).toBe(401);
    expect((await get({ authorization: "Bearer wrong" })).status).toBe(401);
  });

  test("gives a CSV file with one line for each confirmed email", async () => {
    await db()`insert into book_readers (email, book, confirmed_at) values
      ('a@example.com', 'two', '2026-12-02T10:00:00Z'),
      ('b@example.com', 'one', '2026-12-01T10:00:00Z'),
      ('a@example.com', 'one', '2026-12-01T10:00:00Z'),
      ('a@example.com', 'three', null),
      ('c@example.com', 'one', null)`;
    const res = await get({ authorization: "Bearer test-token" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toBe("attachment; filename=book-readers.csv");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toBe("email,books,confirmed_on\na@example.com,one two,2026-12-01\nb@example.com,one,2026-12-01\n");
  });
});
