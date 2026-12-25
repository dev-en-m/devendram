const api = "http://api.test";
const cors = (origin) => ({
  "access-control-allow-origin": origin ?? "*",
  "access-control-allow-credentials": "true",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE",
});

const slugOf = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function mockApi(page, initial, initialEssays = [], initialCards = [], initialBooks = []) {
  let books = initialBooks;
  let rows = initial;
  let cards = initialCards;
  let essays = initialEssays;
  let nextId = 100;
  await page.route(`${api}/**`, async (route) => {
    const request = route.request();
    const headers = { ...cors(request.headers().origin), "content-type": "application/json" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const bearer = request.headers().authorization;
    if (bearer && bearer !== "Bearer e2e-token") return route.fulfill({ status: 401, headers, body: "{}" });
    const parts = new URL(request.url()).pathname.split("/");
    const id = Number(parts[3]);
    if (parts[2] === "session") {
      if (request.method() === "POST" && bearer !== "Bearer e2e-token") return route.fulfill({ status: 401, headers, body: "{}" });
      return route.fulfill({ status: 204, headers });
    }
    if (parts[2] === "board") {
      const reply = (status, data) =>
        route.fulfill({ status, headers, body: data === undefined ? "" : JSON.stringify(data) });
      if (bearer !== "Bearer e2e-token") return reply(401, {});
      const method = request.method();
      const place = (card, index) => {
        const rest = cards.filter((c) => c.id !== card.id);
        const target = rest.filter((c) => c.col === card.col)[index];
        if (!target) cards = [...rest, card];
        else {
          rest.splice(rest.indexOf(target), 0, card);
          cards = rest;
        }
        return card;
      };
      if (!parts[3]) {
        if (method === "GET") return reply(200, cards);
        const input = request.postDataJSON();
        const created = { id: nextId++, col: input.col, title: input.title, note: input.note ?? "", tags: input.tags ?? [] };
        return reply(201, place(created, input.index ?? 999));
      }
      const card = cards.find((c) => c.id === id);
      if (!card) return reply(404, {});
      if (method === "DELETE") {
        cards = cards.filter((c) => c.id !== id);
        return reply(204);
      }
      const input = request.postDataJSON();
      if (parts[4] === "move") return reply(200, place({ ...card, col: input.col }, input.index));
      const next = { ...card, ...input };
      cards = cards.map((c) => (c.id === id ? next : c));
      return reply(200, next);
    }
    if (parts[2] === "books") {
      const reply = (status, data) =>
        route.fulfill({ status, headers, body: data === undefined ? "" : JSON.stringify(data) });
      const method = request.method();
      if (!parts[3] && method === "GET") return reply(200, bearer ? books : books.filter((b) => b.published_at));
      if (parts[4] === "cover" && method === "GET") return route.fulfill({ path: "tests/cover.jpg", contentType: "image/jpeg" });
      if (!bearer) return reply(401, {});
      const input = parts[4] || method === "DELETE" ? {} : request.postDataJSON();
      if (!parts[4] && method !== "DELETE" && !input.title.trim()) return reply(400, {});
      if (!parts[3]) {
        const slug = input.slug ?? slugOf(input.title);
        if (books.some((b) => b.slug === slug)) return reply(409, {});
        const created = { id: nextId++, slug, title: input.title, summary: input.summary, pages: null, has_pdf: false, published_at: null };
        books = [created, ...books];
        return reply(201, created);
      }
      const book = books.find((b) => b.id === id);
      if (!book) return reply(404, {});
      const save = (fields) => {
        books = books.map((b) => (b.id === id ? { ...b, ...fields } : b));
        return reply(200, { ...book, ...fields });
      };
      if (parts[4] === "pdf") return save({ has_pdf: true, pages: Number(new URL(request.url()).searchParams.get("pages")) });
      if (parts[4] === "cover") return save({});
      if (parts[4] === "publish" && method === "DELETE") return save({ published_at: null });
      if (parts[4] === "publish") return book.has_pdf && book.summary ? save({ published_at: book.published_at ?? new Date().toISOString() }) : reply(400, {});
      if (method === "PATCH") return save(input);
      books = books.filter((b) => b.id !== id);
      return reply(204);
    }
    if (parts[2] === "essays") {
      const reply = (status, data) =>
        route.fulfill({ status, headers, body: data === undefined ? "" : JSON.stringify(data) });
      if (bearer !== "Bearer e2e-token") return reply(401, {});
      const eid = Number(parts[3]);
      const essay = essays.find((e) => e.id === eid);
      const method = request.method();
      const now = new Date().toISOString();
      const taken = (slug, except) => essays.some((e) => e.slug === slug && e.id !== except);
      const save = (next) => {
        essays = essays.map((e) => (e.id === next.id ? next : e));
        return next;
      };
      if (!parts[3]) {
        if (method === "GET") return reply(200, essays.map(({ body, ...rest }) => rest));
        const input = request.postDataJSON();
        const slug = input.slug ?? slugOf(input.title);
        if (taken(slug)) return reply(409, {});
        const created = { id: nextId++, slug, title: input.title, body: input.body, published_at: null, created_at: now, updated_at: now };
        essays = [created, ...essays];
        return reply(201, created);
      }
      if (!essay) return reply(404, {});
      if (parts[4] === "publish") {
        if (method === "POST") {
          if (!essay.body.trim()) return reply(400, {});
          return reply(200, save({ ...essay, published_at: essay.published_at ?? now }));
        }
        return reply(200, save({ ...essay, published_at: null }));
      }
      if (method === "GET") return reply(200, essay);
      if (method === "DELETE") {
        essays = essays.filter((e) => e.id !== eid);
        return reply(204);
      }
      const input = request.postDataJSON();
      if (input.slug && taken(input.slug, eid)) return reply(409, {});
      return reply(200, save({ ...essay, ...input, updated_at: now }));
    }
    if (parts[4] === "share") {
      if (request.method() === "POST") {
        const share = { share_id: "abcDEF123456", share_expires_at: new Date(Date.now() + 7 * 86400000).toISOString() };
        rows = rows.map((r) => (r.id === id ? { ...r, ...share } : r));
        return route.fulfill({ status: 200, headers, body: JSON.stringify(share) });
      }
      rows = rows.map((r) => (r.id === id ? { ...r, share_id: null, share_expires_at: null } : r));
      return route.fulfill({ status: 204, headers });
    }
    if (request.method() === "PATCH") {
      rows = rows.map((r) => (r.id === id ? { ...r, ...request.postDataJSON() } : r));
      return route.fulfill({ status: 200, headers, body: "{}" });
    }
    if (request.method() === "DELETE") {
      rows = rows.filter((r) => r.id !== id);
      return route.fulfill({ status: 204, headers });
    }
    const visible = bearer ? rows : rows.filter((r) => r.is_public);
    return route.fulfill({ status: 200, headers, body: JSON.stringify(visible) });
  });
}

module.exports = { api, mockApi };
