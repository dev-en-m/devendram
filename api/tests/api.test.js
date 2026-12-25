import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import { ensureSchema } from "../src/bookmarks.js";
import { ensureEssaySchema } from "../src/essays.js";
import { isOwner } from "../src/auth.js";
import { start } from "../src/app.js";

let server;
let base;

beforeAll(async () => {
  await ensureSchema();
  await ensureEssaySchema();
  server = await start({ port: 0 });
  base = `http://localhost:${server.address().port}`;
});

afterAll(() => server.close());

beforeEach(async () => {
  await db()`truncate bookmarks restart identity`;
  await db()`truncate essays restart identity`;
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
    expect(await res.json()).toEqual({ saved: 1, skipped: 1, added: 1 });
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
    expect(await (await post({ body: { items } })).json()).toEqual({ saved: 500, skipped: 0, added: 500 });
  });
});

describe("sharing", () => {
  const share = (id, method = "POST", headers = auth) => call(`/api/bookmarks/${id}/share`, { method, headers });

  test("share and stop need the token", async () => {
    expect((await share(1, "POST", {})).status).toBe(401);
    expect((await share(1, "DELETE", {})).status).toBe(401);
  });

  test("share returns a link, the same link again, and 404 or 400 for bad ids", async () => {
    const row = await save({ url: "https://a.com/x", title: "X" });
    const first = await (await share(row.id)).json();
    expect(first.share_id).toMatch(/^[A-Za-z0-9_-]{12}$/);
    expect((await (await share(row.id)).json()).share_id).toBe(first.share_id);
    expect((await share(9999)).status).toBe(404);
    expect((await share("abc")).status).toBe(400);
  });

  test("stop removes the link, can repeat, and answers 404 for an unknown gem", async () => {
    const row = await save({ url: "https://a.com/x" });
    const { share_id } = await (await share(row.id)).json();
    expect((await share(row.id, "DELETE")).status).toBe(204);
    expect((await call(`/share/${share_id}`)).status).toBe(404);
    expect((await share(row.id, "DELETE")).status).toBe(204);
    expect((await share(9999, "DELETE")).status).toBe(404);
    expect((await share("abc", "DELETE")).status).toBe(400);
  });

  test("the share page shows the gem with safe headers and preview tags", async () => {
    const row = await save({ url: "https://a.com/page?x=1&y=2", title: "Hello & welcome" });
    const { share_id } = await (await share(row.id)).json();
    const res = await call(`/share/${share_id}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    );
    const html = await res.text();
    expect(html).toContain("<title>Hello &amp; welcome - Devendra Mulewa</title>");
    expect(html).toContain('<meta property="og:title" content="Hello &amp; welcome">');
    expect(html).toContain(`https://devendram.com/gems/${share_id}`);
    expect(html).toContain('href="https://a.com/page?x=1&amp;y=2"');
    expect(html).toMatch(/Saved on [A-Z][a-z]+ \d{1,2}, \d{4}/);
    expect(html).toMatch(/This link expires on [A-Z][a-z]+ \d{1,2}, \d{4}/);
  });

  test("the share page uses the site design", async () => {
    const row = await save({ url: "https://a.com/design", title: "Design check" });
    const { share_id } = await (await share(row.id)).json();
    const html = await (await call(`/share/${share_id}`)).text();
    expect(html).toContain("Inter");
    expect(html).toContain("PT Serif");
    expect(html).toContain("#15803d");
    expect(html).toContain("max-width:624px");
    expect(html).not.toContain("Figtree");
    expect(html).not.toMatch(/https?:\/\/fonts\./);
    expect(html).toContain('aria-label="DM, Devendra Mulewa, home"');
    expect(html).toContain("&copy; Devendra Mulewa");
    expect(html).toContain('<a href="/work.html">Work</a>');
    expect(html).toContain('<a href="https://drive.google.com/file/d/1UA_P0h3RzOFDW6-6Bz0_c33vS2OEr2xJ/view?usp=sharing" target="_blank" rel="noopener noreferrer">Resume</a>');
    expect(html).toContain("<h1>Design check</h1>");
    expect(html).not.toContain("<script");
  });

  test("the share page escapes a hostile title and url", async () => {
    const title = `<script>alert(1)</script>"'<img src=x onerror=alert(2)>`;
    const row = await save({ url: 'https://a.com/"onmouseover="alert(3)', title });
    const { share_id } = await (await share(row.id)).json();
    const html = await (await call(`/share/${share_id}`)).text();
    expect(html).not.toContain("<script>alert(1)");
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain('"onmouseover="alert(3)');
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  test("an empty title falls back to the url", async () => {
    const row = await save({ url: "https://a.com/notitle" });
    const { share_id } = await (await share(row.id)).json();
    expect(await (await call(`/share/${share_id}`)).text()).toContain("<h1>https://a.com/notitle</h1>");
  });

  test("an unknown, malformed, or expired link answers 404 with noindex", async () => {
    const row = await save({ url: "https://a.com/x" });
    const { share_id } = await (await share(row.id)).json();
    await db()`update bookmarks set share_expires_at = now() - interval '1 second' where id = ${row.id}`;
    for (const hash of [share_id, "AAAAAAAAAAAA", "short", "has space!!!!"]) {
      const res = await call(`/share/${encodeURIComponent(hash)}`);
      expect(res.status).toBe(404);
      expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
      expect(await res.text()).toContain("This link is not available.");
    }
  });
});

describe("essay owner endpoints", () => {
  const send = (path, { method = "GET", headers = auth, body, raw } = {}) => call(path, { method, headers, body, raw });
  const create = async (data = { title: "First essay", body: "Hello" }) =>
    (await send("/api/essays", { method: "POST", body: data })).json();

  test("every owner endpoint needs the token", async () => {
    for (const [method, path] of [
      ["GET", "/api/essays"],
      ["GET", "/api/essays/1"],
      ["POST", "/api/essays"],
      ["PATCH", "/api/essays/1"],
      ["DELETE", "/api/essays/1"],
      ["POST", "/api/essays/1/publish"],
      ["DELETE", "/api/essays/1/publish"],
    ]) {
      expect((await send(path, { method, headers: {} })).status).toBe(401);
    }
  });

  test("creates a draft", async () => {
    const res = await send("/api/essays", { method: "POST", body: { title: " First essay ", body: "Hello" } });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ slug: "first-essay", title: "First essay", body: "Hello", published_at: null });
  });

  test("refuses bad input when creating", async () => {
    const post = (body, raw) => send("/api/essays", { method: "POST", body, raw });
    for (const bad of [
      {},
      { title: "   " },
      { title: 5 },
      { title: "x".repeat(201) },
      { title: "T", body: 5 },
      { title: "T", body: "x".repeat(200001) },
      { title: "T", slug: "Bad Slug" },
      { title: "T", slug: "x".repeat(81) },
    ]) {
      expect((await post(bad)).status).toBe(400);
    }
    expect((await post(undefined, "{")).status).toBe(400);
  });

  test("lists all essays without the body, and reads one with the body", async () => {
    const essay = await create();
    await create({ title: "Second", body: "B" });
    const list = await (await send("/api/essays")).json();
    expect(list.map((e) => e.slug)).toEqual(["second", "first-essay"]);
    expect("body" in list[0]).toBe(false);
    expect((await (await send(`/api/essays/${essay.id}`)).json()).body).toBe("Hello");
    expect((await send("/api/essays/9999")).status).toBe(404);
    expect((await send("/api/essays/abc")).status).toBe(400);
  });

  test("updates an essay and validates the fields", async () => {
    const essay = await create();
    const patch = (body, id = essay.id) => send(`/api/essays/${id}`, { method: "PATCH", body });
    const ok = await patch({ title: "New title", body: "New body", slug: "new-slug" });
    expect(await ok.json()).toMatchObject({ title: "New title", body: "New body", slug: "new-slug" });
    expect((await patch({})).status).toBe(200);
    expect((await patch({ title: "" })).status).toBe(400);
    expect((await patch({ slug: "Bad Slug" })).status).toBe(400);
    expect((await patch({ body: 5 })).status).toBe(400);
    expect((await patch({ title: "x" }, 9999)).status).toBe(404);
    expect((await patch({ title: "x" }, "abc")).status).toBe(400);
    expect((await send(`/api/essays/${essay.id}`, { method: "PATCH", raw: "{" })).status).toBe(400);
  });

  test("a slug that is taken answers 409", async () => {
    await create({ title: "One", body: "x" });
    const two = await create({ title: "Two", body: "x" });
    expect((await send(`/api/essays/${two.id}`, { method: "PATCH", body: { slug: "one" } })).status).toBe(409);
  });

  test("publish needs text, then unpublish and delete work", async () => {
    const empty = await create({ title: "Empty", body: "  " });
    expect((await send(`/api/essays/${empty.id}/publish`, { method: "POST" })).status).toBe(400);
    const essay = await create();
    const published = await (await send(`/api/essays/${essay.id}/publish`, { method: "POST" })).json();
    expect(published.published_at).not.toBeNull();
    expect((await send(`/api/essays/${essay.id}/publish`, { method: "DELETE" })).status).toBe(200);
    expect((await send("/api/essays/9999/publish", { method: "POST" })).status).toBe(404);
    expect((await send("/api/essays/9999/publish", { method: "DELETE" })).status).toBe(404);
    expect((await send("/api/essays/abc/publish", { method: "POST" })).status).toBe(400);
    expect((await send("/api/essays/abc/publish", { method: "DELETE" })).status).toBe(400);
    expect((await send(`/api/essays/${essay.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await send(`/api/essays/${essay.id}`, { method: "DELETE" })).status).toBe(404);
    expect((await send("/api/essays/abc", { method: "DELETE" })).status).toBe(400);
  });
});

describe("public essay pages", () => {
  const publish = async (data) => {
    const essay = await (await call("/api/essays", { method: "POST", headers: auth, body: data })).json();
    await call(`/api/essays/${essay.id}/publish`, { method: "POST", headers: auth });
    return essay;
  };

  test("the index says so when there are no essays", async () => {
    const res = await call("/essays");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Nothing here yet.");
  });

  test("the index has a description and social tags", async () => {
    const html = await (await call("/essays")).text();
    expect(html).toContain('<meta name="description" content="Essays by Devendra Mulewa');
    expect(html).toContain('<meta property="og:type" content="website">');
    expect(html).toContain('<meta property="og:title" content="Essays - Devendra Mulewa">');
    expect(html).toContain('<meta property="og:url" content="https://devendram.com/essays">');
    expect(html).toContain('<meta property="og:image" content="https://devendram.com/images/share-card.png">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
  });

  test("the index lists published essays newest first with month and year, and no drafts", async () => {
    await publish({ title: "Older essay", body: "a" });
    await new Promise((r) => setTimeout(r, 5));
    await publish({ title: "Newer essay", body: "b" });
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "Secret draft", body: "c" } });
    const res = await call("/essays");
    const html = await res.text();
    expect(html.indexOf("Newer essay")).toBeLessThan(html.indexOf("Older essay"));
    expect(html).not.toContain("Secret draft");
    expect(html).toContain('<a href="/essays/newer-essay">Newer essay</a>');
    expect(html).toMatch(/[A-Z][a-z]+ \d{4}/);
    expect(html).toContain('<link rel="alternate" type="application/rss+xml" title="Essays" href="/essays/feed.xml">');
    expect(html).not.toContain("noindex");
    expect(res.headers.get("x-robots-tag")).toBeNull();
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'none'");
  });

  test("an essay page uses the site design and keeps its footer links", async () => {
    await publish({ title: "Design Essay", body: "Body." });
    const html = await (await call("/essays/design-essay")).text();
    expect(html).toContain("PT Serif");
    expect(html).toContain("#15803d");
    expect(html).not.toContain("Figtree");
    expect(html).toContain('aria-label="DM, Devendra Mulewa, home"');
    expect(html).toContain('<a href="/essays">Essays</a>');
    expect(html).toContain('<a href="https://github.com/dev-en-m"');
    expect(html).toContain("&copy; Devendra Mulewa");
    expect(html).toContain('<a href="/essays">All essays</a>');
  });

  test("the index and an essay load the analytics filter before the two Vercel scripts", async () => {
    await publish({ title: "Counted Essay", body: "Body." });
    for (const path of ["/essays", "/essays/counted-essay"]) {
      const html = await (await call(path)).text();
      expect([...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(([, src]) => src)).toEqual([
        "/analytics.js",
        "/_vercel/insights/script.js",
        "/_vercel/speed-insights/script.js",
      ]);
    }
  });

  test("the essay menu links to the books page after Things", async () => {
    const html = await (await call("/essays")).text();
    expect(html).toContain('<li><a href="/things.html">Things</a></li>\n<li><a href="/books.html">Books</a></li>');
  });

  test("the essay index uses a plain list with the month and year on the right", async () => {
    await publish({ title: "Index Essay", body: "Body." });
    const html = await (await call("/essays")).text();
    expect(html).toContain('class="rows"');
    expect(html).toContain("justify-content:space-between");
    expect(html).toContain("<h1>Essays</h1>");
  });

  test("an essay page shows the title, month and year, text, and preview tags", async () => {
    await publish({ title: "On Writing", body: "First paragraph.\n\nSee https://example.com/x.\nSecond line." });
    const res = await call("/essays/on-writing");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>On Writing - Devendra Mulewa</title>");
    expect(html).toContain("<h1>On Writing</h1>");
    expect(html).toMatch(/<p class="m">[A-Z][a-z]+ \d{4}<\/p>/);
    expect(html).toContain("<p>First paragraph.</p>");
    expect(html).toContain('<a href="https://example.com/x" rel="noopener noreferrer">https://example.com/x</a>');
    expect(html).toContain('<meta property="og:type" content="article">');
    expect(html).toContain('<meta property="og:url" content="https://devendram.com/essays/on-writing">');
    expect(html).toContain('<link rel="canonical" href="https://devendram.com/essays/on-writing">');
    expect(html).toContain('<meta name="description" content="First paragraph. See https://example.com/x. Second line.">');
    expect(html).not.toContain("noindex");
    expect(res.headers.get("x-robots-tag")).toBeNull();
  });

  test("a draft, an unknown slug, and a bad slug answer 404", async () => {
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "Draft one", body: "x" } });
    for (const slug of ["draft-one", "missing", "Bad%20Slug"]) {
      const res = await call(`/essays/${slug}`);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain("This link is not available.");
    }
  });

  test("an unpublished essay disappears", async () => {
    const essay = await publish({ title: "Gone soon", body: "x" });
    expect((await call("/essays/gone-soon")).status).toBe(200);
    await call(`/api/essays/${essay.id}/publish`, { method: "DELETE", headers: auth });
    expect((await call("/essays/gone-soon")).status).toBe(404);
  });

  test("hostile text is escaped on the index, the page, and the feed", async () => {
    await publish({ title: `<script>alert(1)</script> & "q"`, body: `<img src=x onerror=alert(2)>` });
    for (const [path, slugPage] of [["/essays", false], ["/essays/script-alert-1-script-q", true], ["/essays/feed.xml", false]]) {
      const text = await (await call(path)).text();
      expect(text).not.toContain("<script>alert(1)");
      expect(text).not.toContain("<img src=x");
      expect(text).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
      if (slugPage) expect(text).toContain("&lt;img src=x onerror=alert(2)&gt;");
    }
  });

  test("the feed is RSS with the published essays only", async () => {
    await publish({ title: "Feed one", body: "Body one & more" });
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "Draft", body: "x" } });
    const res = await call("/essays/feed.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/rss+xml");
    const xml = await res.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<title>Essays - Devendra Mulewa</title>");
    expect(xml).toContain('<atom:link href="https://devendram.com/essays/feed.xml" rel="self" type="application/rss+xml"/>');
    expect(xml).toContain("<item>");
    expect(xml).toContain("<link>https://devendram.com/essays/feed-one</link>");
    expect(xml).toContain('<guid isPermaLink="true">https://devendram.com/essays/feed-one</guid>');
    expect(xml).toMatch(/<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} /);
    expect(xml).toContain("Body one &amp;amp; more");
    expect(xml).not.toContain("Draft");
  });

  test("the sitemap lists published essays only, with lastmod", async () => {
    const one = await publish({ title: "Map one", body: "x" });
    await publish({ title: "Map <two>", body: "x" });
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "Secret draft", body: "x" } });
    const res = await call("/essays/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const xml = await res.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("<loc>https://devendram.com/essays/map-one</loc>");
    expect(xml).toContain("<loc>https://devendram.com/essays/map-two</loc>");
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}T[\d:.]+Z<\/lastmod>/);
    expect(xml).not.toContain("secret-draft");
    expect(xml).not.toContain("sitemap.xml</loc>");
    expect(one.slug).toBe("map-one");
  });

  test("an unpublished essay leaves the sitemap, and the owner cookie does not add drafts", async () => {
    const essay = await publish({ title: "Gone soon", body: "x" });
    await call(`/api/essays/${essay.id}/publish`, { method: "DELETE", headers: auth });
    const cookie = (await call("/api/session", { method: "POST", headers: auth })).headers.get("set-cookie").split(";")[0];
    const xml = await (await call("/essays/sitemap.xml", { headers: { cookie } })).text();
    expect(xml).not.toContain("gone-soon");
    expect(xml).not.toContain("<url>");
  });

  test("sitemap.xml is not treated as an essay slug", async () => {
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "x", body: "y", slug: "sitemap" } });
    const res = await call("/essays/sitemap.xml");
    expect(res.headers.get("content-type")).toContain("application/xml");
  });

  test("the feed keeps the paragraphs, links, and literal tags of an essay", async () => {
    await publish({ title: "Feed Format", body: "First.\n\nSee https://example.com/x and <div>." });
    const xml = await (await call("/essays/feed.xml")).text();
    expect(xml).toContain(
      "<description>&lt;p&gt;First.&lt;/p&gt;\n&lt;p&gt;See &lt;a href=&quot;https://example.com/x&quot; rel=&quot;noopener noreferrer&quot;&gt;https://example.com/x&lt;/a&gt; and &amp;lt;div&amp;gt;.&lt;/p&gt;</description>"
    );
  });

  test("an empty feed is still valid", async () => {
    const xml = await (await call("/essays/feed.xml")).text();
    expect(xml).toContain("<channel>");
    expect(xml).not.toContain("<item>");
  });
});

describe("owner session cookie", () => {
  const cookieOf = (res) => res.headers.get("set-cookie").split(";")[0];

  test("starting a session needs the token and sets a cookie that hides the token", async () => {
    expect((await call("/api/session", { method: "POST" })).status).toBe(401);
    const res = await call("/api/session", { method: "POST", headers: auth });
    expect(res.status).toBe(204);
    const header = res.headers.get("set-cookie");
    expect(header).toContain("gems_owner=");
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).not.toContain("test-token");
  });

  test("ending a session clears the cookie", async () => {
    const res = await call("/api/session", { method: "DELETE" });
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  test("CORS allows credentials for the site", async () => {
    const res = await call("/api/session", { method: "POST", headers: { ...auth, origin: "https://site.test" } });
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
  });

  test("the owner sees drafts on the essays list, marked as drafts, and a Write link", async () => {
    const make = async (data, publish) => {
      const essay = await (await call("/api/essays", { method: "POST", headers: auth, body: data })).json();
      if (publish) await call(`/api/essays/${essay.id}/publish`, { method: "POST", headers: auth });
      return essay;
    };
    await make({ title: "Public essay", body: "a" }, true);
    await new Promise((r) => setTimeout(r, 5));
    await make({ title: "Private draft", body: "b" }, false);
    const cookie = cookieOf(await call("/api/session", { method: "POST", headers: auth }));

    const owner = await call("/essays", { headers: { cookie } });
    const html = await owner.text();
    expect(html).toContain('<a href="/essays/private-draft">Private draft</a> <span class="m">Draft</span>');
    expect(html).toMatch(/Public essay<\/a> <span class="m">[A-Z][a-z]+ \d{4}<\/span>/);
    expect(html.indexOf("Private draft")).toBeLessThan(html.indexOf("Public essay"));
    expect(html).toContain('<a href="/write.html">Write</a>');
    expect(owner.headers.get("vary")).toContain("Cookie");
    expect(owner.headers.get("cache-control")).toBe("no-store");

    for (const headers of [{}, { cookie: "gems_owner=bad" }]) {
      const visitor = await (await call("/essays", { headers })).text();
      expect(visitor).not.toContain("Private draft");
      expect(visitor).not.toContain("/write.html");
      expect(visitor).toContain("Public essay");
    }
  });

  test("the owner can open a draft, which stays out of search engines, and a visitor gets 404", async () => {
    const essay = await (await call("/api/essays", { method: "POST", headers: auth, body: { title: "Hidden draft", body: "Secret text" } })).json();
    const cookie = cookieOf(await call("/api/session", { method: "POST", headers: auth }));
    const res = await call(`/essays/${essay.slug}`, { headers: { cookie } });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const html = await res.text();
    expect(html).toContain("Secret text");
    expect(html).toContain('<p class="m">Draft</p>');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect((await call(`/essays/${essay.slug}`)).status).toBe(404);
  });

  test("a published essay stays indexable for the owner", async () => {
    const essay = await (await call("/api/essays", { method: "POST", headers: auth, body: { title: "Live one", body: "x" } })).json();
    await call(`/api/essays/${essay.id}/publish`, { method: "POST", headers: auth });
    const cookie = cookieOf(await call("/api/session", { method: "POST", headers: auth }));
    const res = await call(`/essays/${essay.slug}`, { headers: { cookie } });
    expect(res.headers.get("x-robots-tag")).toBeNull();
    expect(await res.text()).not.toContain("noindex");
  });

  test("the feed never lists drafts, even for the owner", async () => {
    await call("/api/essays", { method: "POST", headers: auth, body: { title: "Feed draft", body: "x" } });
    const cookie = cookieOf(await call("/api/session", { method: "POST", headers: auth }));
    expect(await (await call("/essays/feed.xml", { headers: { cookie } })).text()).not.toContain("Feed draft");
  });

  test("a cookie does not open the owner endpoints", async () => {
    const cookie = cookieOf(await call("/api/session", { method: "POST", headers: auth }));
    expect((await call("/api/essays", { headers: { cookie } })).status).toBe(401);
    expect((await call("/api/bookmarks", { method: "POST", headers: { cookie }, body: { url: "https://a.com" } })).status).toBe(401);
  });
});

describe("server entry", () => {
  test("starts a server on the PORT env value", async () => {
    const { server: entry } = await import("../src/server.js");
    expect(entry.listening).toBe(true);
    entry.close();
  });
});
