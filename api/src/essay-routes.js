import {
  createEssay,
  deleteEssay,
  getEssay,
  getEssayBySlug,
  getPublishedBySlug,
  listEssays,
  listForOwner,
  listPublished,
  publishEssay,
  unpublishEssay,
  updateEssay,
} from "./essays.js";
import { renderEssayIndex, renderEssayPage, renderFeed, renderSitemap } from "./essay-pages.js";
import { hasSession } from "./session.js";
import { renderNotFound } from "./share-page.js";

export const SLUG =/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PAGE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

function readFields(input, { create }) {
  const body = input ?? {};
  const fields = {};
  if (create || body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 200) return null;
    fields.title = body.title.trim();
  }
  if (body.body !== undefined) {
    if (typeof body.body !== "string" || body.body.length > 200000) return null;
    fields.body = body.body;
  }
  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || body.slug.length > 80 || !SLUG.test(body.slug)) return null;
    fields.slug = body.slug;
  }
  return fields;
}

export function essayRoutes(app, requireOwner, error) {
  const withId = (handler) => async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return error(res, 400, "invalid request");
    return handler(id, req, res);
  };
  const found = (res, row) => (row ? res.json(row) : error(res, 404, "not found"));

  app.get("/api/essays", requireOwner, async (_req, res) => res.json(await listEssays()));

  app.get("/api/essays/:id", requireOwner, withId(async (id, _req, res) => found(res, await getEssay(id))));

  app.post("/api/essays", requireOwner, async (req, res) => {
    const fields = readFields(req.body, { create: true });
    if (!fields) return error(res, 400, "invalid essay");
    res.status(201).json(await createEssay(fields));
  });

  app.patch(
    "/api/essays/:id",
    requireOwner,
    withId(async (id, req, res) => {
      const fields = readFields(req.body, { create: false });
      if (!fields) return error(res, 400, "invalid essay");
      try {
        found(res, await updateEssay(id, fields));
      } catch {
        error(res, 409, "slug taken");
      }
    })
  );

  app.delete(
    "/api/essays/:id",
    requireOwner,
    withId(async (id, _req, res) =>
      (await deleteEssay(id)) ? res.sendStatus(204) : error(res, 404, "not found")
    )
  );

  app.post(
    "/api/essays/:id/publish",
    requireOwner,
    withId(async (id, _req, res) => {
      const essay = await getEssay(id);
      if (!essay) return error(res, 404, "not found");
      if (!essay.body.trim()) return error(res, 400, "write some text first");
      res.json(await publishEssay(id));
    })
  );

  app.delete(
    "/api/essays/:id/publish",
    requireOwner,
    withId(async (id, _req, res) => found(res, await unpublishEssay(id)))
  );

  app.get("/essays", async (req, res) => {
    const owner = hasSession(req);
    const rows = owner ? await listForOwner() : await listPublished();
    res.set({ ...PAGE_HEADERS, vary: "Cookie" }).type("html").send(renderEssayIndex(rows, { owner }));
  });

  app.get("/essays/feed.xml", async (_req, res) => {
    res.set({ ...PAGE_HEADERS, "content-type": "application/rss+xml; charset=utf-8" }).send(renderFeed(await listPublished()));
  });

  app.get("/essays/sitemap.xml", async (_req, res) => {
    res.set({ ...PAGE_HEADERS, "content-type": "application/xml; charset=utf-8" }).send(renderSitemap(await listPublished()));
  });

  app.get("/essays/:slug", async (req, res) => {
    res.set({ ...PAGE_HEADERS, vary: "Cookie" });
    const find = hasSession(req) ? getEssayBySlug : getPublishedBySlug;
    const essay = SLUG.test(req.params.slug) ? await find(req.params.slug) : null;
    if (!essay) return res.status(404).type("html").send(renderNotFound());
    if (!essay.published_at) res.set("x-robots-tag", "noindex, nofollow");
    res.type("html").send(renderEssayPage(essay));
  });
}
