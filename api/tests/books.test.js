import { afterAll, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from "bun:test";
import { promises as dns } from "node:dns";
import { db } from "../src/db.js";
import { pdfParts } from "../src/books.js";
import { confirmToken } from "../src/book-readers.js";
import { start } from "../src/app.js";

const realFetch = globalThis.fetch;
const owner = { authorization: "Bearer test-token" };
const PDF = Buffer.concat([Buffer.from("%PDF-1.7\n"), Buffer.alloc(2500000, 7), Buffer.from("end")]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(500, 1)]);
let server;
let base;
let mails;

beforeAll(async () => {
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
  spyOn(dns, "resolveMx").mockImplementation(async () => [{ priority: 1, exchange: "mx.example.com" }]);
  globalThis.fetch = (url, init) => {
    if (!String(url).startsWith("https://api.resend.com")) return realFetch(url, init);
    mails.push(JSON.parse(init.body));
    return Promise.resolve(new Response("{}"));
  };
});
afterAll(() => {
  globalThis.fetch = realFetch;
  mock.restore();
  server.close();
});
beforeEach(async () => {
  mails = [];
  process.env.RESEND_API_KEY = "test-key";
  process.env.API_TOKEN = "test-token";
  await db()`truncate books, book_readers, book_emails restart identity`;
});

const call = (method, path, { body, headers = owner, type = "application/json" } = {}) =>
  realFetch(`${base}/api/books${path}`, {
    method,
    headers: { ...headers, ...(body !== undefined && { "content-type": type }) },
    body: body === undefined || Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
const create = async (fields = {}) => (await call("POST", "", { body: { title: "Lead Flow", summary: "How it works.", ...fields } })).json();
const putPdf = (id, body = PDF, pages = 33, type = "application/pdf") => call("POST", `/${id}/pdf?pages=${pages}`, { body, type });
const putCover = (id, body = JPEG, type = "image/jpeg") => call("POST", `/${id}/cover`, { body, type });
const publish = (id) => call("POST", `/${id}/publish`);
const ready = async (fields) => {
  const book = await create(fields);
  await putPdf(book.id);
  await putCover(book.id);
  return (await publish(book.id)).json();
};
const reader = async (book, confirmed = true) => {
  const [{ id }] = await db()`
    insert into book_readers (email, book, confirmed_at) values ('a@example.com', ${book}, ${confirmed ? new Date() : null}) returning id`;
  return confirmToken(id);
};

describe("access", () => {
  test("every change needs the token", async () => {
    const { id } = await create();
    for (const [method, path] of [
      ["POST", ""], ["PATCH", `/${id}`], ["DELETE", `/${id}`], ["POST", `/${id}/pdf`],
      ["POST", `/${id}/cover`], ["POST", `/${id}/publish`], ["DELETE", `/${id}/publish`],
    ]) {
      expect((await call(method, path, { headers: {} })).status).toBe(401);
    }
    expect((await call("GET", "", { headers: { authorization: "Bearer wrong" } })).status).toBe(401);
  });

  test("visitors see published books only, newest first, and the owner sees all", async () => {
    await ready();
    await ready({ title: "Second" });
    await create({ title: "Draft" });
    await db()`update books set published_at = now() - interval '1 day' where slug = 'lead-flow'`;
    const visible = await (await call("GET", "", { headers: {} })).json();
    expect(visible.map((book) => book.slug)).toEqual(["second", "lead-flow"]);
    expect(Object.keys(visible[0]).sort()).toEqual(["has_pdf", "id", "pages", "published_at", "slug", "summary", "title", "updated_at"]);
    const all = await (await call("GET", "")).json();
    expect(all.map((book) => book.slug)).toEqual(["draft", "second", "lead-flow"]);
  });
});

describe("the text of a book", () => {
  test("creates a draft, with a slug from the title or a given slug", async () => {
    expect(await create({ title: " Lead Flow ", summary: " Text " })).toMatchObject({
      slug: "lead-flow", title: "Lead Flow", summary: "Text", pages: null, has_pdf: false, published_at: null,
    });
    expect((await create({ title: "Lead Flow: Durable", slug: "durable" })).slug).toBe("durable");
    expect((await create({ title: "No summary", summary: undefined })).summary).toBe("");
  });

  test("refuses a slug that is taken", async () => {
    await create();
    const res = await call("POST", "", { body: { title: "Lead Flow" } });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "slug taken" });
  });

  test("refuses bad fields", async () => {
    for (const body of [{}, { title: 5 }, { title: " " }, { title: "a".repeat(201) }, { title: "a", summary: 5 }, { title: "a", summary: "a".repeat(501) }, { title: "a", slug: "Not A Slug" }, { title: "a", slug: "a".repeat(81) }, { title: "a", slug: 5 }]) {
      expect((await call("POST", "", { body })).status).toBe(400);
    }
    expect((await call("POST", "")).status).toBe(400);
  });

  test("changes the title and the summary, and keeps the slug", async () => {
    const { id } = await create();
    const res = await call("PATCH", `/${id}`, { body: { title: "New", slug: "new" } });
    expect(await res.json()).toMatchObject({ title: "New", summary: "How it works.", slug: "lead-flow" });
    expect(await (await call("PATCH", `/${id}`, { body: { summary: "Other" } })).json()).toMatchObject({ title: "New", summary: "Other" });
    expect((await call("PATCH", `/${id}`, { body: { title: "" } })).status).toBe(400);
    expect((await call("PATCH", "/99", { body: { title: "x" } })).status).toBe(404);
    expect((await call("PATCH", "/x", { body: { title: "x" } })).status).toBe(400);
    expect((await call("PATCH", "/99999999999", { body: { title: "x" } })).status).toBe(400);
  });

  test("deletes a book", async () => {
    const { id } = await create();
    expect((await call("DELETE", `/${id}`)).status).toBe(204);
    expect((await call("DELETE", `/${id}`)).status).toBe(404);
  });
});

describe("the files of a book", () => {
  test("saves the PDF with the page count", async () => {
    const { id } = await create();
    const res = await putPdf(id);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ pages: 33, has_pdf: true });
    expect((await putPdf(99)).status).toBe(404);
  });

  test("refuses a file that is not a PDF, is too large, or has a bad page count", async () => {
    const { id } = await create();
    expect((await putPdf(id, Buffer.from("hello"))).status).toBe(400);
    expect((await putPdf(id, PDF, 33, "text/plain")).status).toBe(400);
    for (const pages of ["", "0", "1.5", "2001", "x"]) expect((await putPdf(id, PDF, pages)).status).toBe(400);
    expect((await putPdf(id, Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(15 * 1024 * 1024)]))).status).toBe(400);
    expect((await (await call("GET", "")).json())[0].has_pdf).toBe(false);
  });

  test("saves a JPEG cover and shows it only for a published book", async () => {
    const { id } = await create();
    expect((await putCover(id)).status).toBe(200);
    expect((await putCover(99)).status).toBe(404);
    expect((await putCover(id, Buffer.from("hello"))).status).toBe(400);
    expect((await putCover(id, JPEG, "image/png")).status).toBe(400);
    expect((await putCover(id, Buffer.concat([JPEG, Buffer.alloc(310 * 1024)]))).status).toBe(400);
    expect((await call("GET", "/lead-flow/cover", { headers: {} })).status).toBe(404);
    await putPdf(id);
    await publish(id);
    const res = await call("GET", "/lead-flow/cover", { headers: {} });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).equals(JPEG)).toBe(true);
  });
});

describe("publishing", () => {
  test("needs a PDF, a cover, and a summary", async () => {
    const { id } = await create({ summary: "" });
    const refused = async () => {
      const res = await publish(id);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "not ready" });
    };
    await refused();
    await putPdf(id);
    await refused();
    await putCover(id);
    await refused();
    await call("PATCH", `/${id}`, { body: { summary: "Text" } });
    expect((await (await publish(id)).json()).published_at).toBeString();
    expect((await publish(99)).status).toBe(404);
  });

  test("keeps the first date for a repeat, and unpublish removes the book from the list", async () => {
    const book = await ready();
    expect((await (await publish(book.id)).json()).published_at).toBe(book.published_at);
    const res = await call("DELETE", `/${book.id}/publish`);
    expect((await res.json()).published_at).toBeNull();
    expect(await (await call("GET", "", { headers: {} })).json()).toEqual([]);
    expect((await call("DELETE", "/99/publish")).status).toBe(404);
  });

  test("a published book cannot lose its summary", async () => {
    const { id } = await ready();
    expect((await call("PATCH", `/${id}`, { body: { summary: " " } })).status).toBe(400);
  });
});

describe("the PDF for a reader", () => {
  const download = (token) => call("GET", `/pdf?token=${token}`, { headers: {} });

  test("a confirmed reader gets the complete file", async () => {
    await ready();
    const res = await download(await reader("lead-flow"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="lead-flow.pdf"');
    expect(res.headers.get("content-length")).toBe(String(PDF.length));
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(Buffer.from(await res.arrayBuffer()).equals(PDF)).toBe(true);
  });

  test("refuses a bad link, a reader who did not confirm, and a book that is not published", async () => {
    const book = await ready();
    expect((await download("")).status).toBe(400);
    expect((await download("1.2.3")).status).toBe(400);
    expect((await call("GET", "/pdf", { headers: {} })).status).toBe(400);
    const token = await reader("lead-flow", false);
    expect((await download(token)).status).toBe(400);
    await db()`update book_readers set confirmed_at = now()`;
    expect((await download(token)).status).toBe(200);
    await call("DELETE", `/${book.id}/publish`);
    expect((await download(token)).status).toBe(400);
  });

  test("stops when the owner replaces the PDF during a download", async () => {
    const { id } = await ready();
    const parts = pdfParts({ id, size: PDF.length, version: "old" });
    await expect(parts.next()).rejects.toThrow("pdf changed");
  });
});

describe("the email and the confirmation", () => {
  const ask = (book) => call("POST", "/readers", { body: { email: "a@example.com", book }, headers: { "x-real-ip": `10.1.0.${book.length}` } });
  const confirm = (token) => call("POST", "/readers/confirm", { body: { token }, headers: {} });
  const tokenOf = (mail) => mail.text.match(/confirm\.html#(\S+)/)[1];

  test("name a published book by its title, and the HTML has no open markup", async () => {
    await ready({ title: "Lead <b>Flow</b> & more", slug: "lead-flow" });
    expect((await ask("lead-flow")).status).toBe(204);
    expect(mails[0].text).toContain("You asked for the free book “Lead <b>Flow</b> & more” from devendram.com.");
    expect(mails[0].html).toContain("You asked for the free book “Lead &lt;b&gt;Flow&lt;/b&gt; &amp; more” from devendram.com.");
    expect(mails[0].html).not.toContain("<b>");
    const res = await confirm(tokenOf(mails[0]));
    expect(await res.json()).toEqual({ book: "lead-flow", title: "Lead <b>Flow</b> & more" });
  });

  test("refuse a book that is not published", async () => {
    expect((await ask("lead-flow")).status).toBe(404);
    const { id } = await ready();
    expect((await ask("lead-flow")).status).toBe(204);
    await call("DELETE", `/${id}/publish`);
    expect((await ask("lead-flow")).status).toBe(404);
    expect(mails).toHaveLength(1);
    expect((await confirm(tokenOf(mails[0]))).status).toBe(400);
  });
});
