import express from "express";
import {
  addBookmark,
  createShare,
  ensureSchema,
  getShared,
  importBookmarks,
  parseDate,
  listBookmarks,
  removeBookmark,
  setPublic,
  SHARE_ID,
  SOURCES,
  stopShare,
} from "./bookmarks.js";
import { isOwner } from "./auth.js";
import { boardRoutes } from "./board-routes.js";
import { ensureBoardSchema } from "./board.js";
import { bookReaderRoutes } from "./book-reader-routes.js";
import { ensureBookReaderSchema } from "./book-readers.js";
import { bookRoutes } from "./book-routes.js";
import { ensureBookSchema } from "./books.js";
import { essayRoutes } from "./essay-routes.js";
import { mcpRoutes } from "./mcp.js";
import { cookieHeader, sessionValue } from "./session.js";
import { ensureEssaySchema } from "./essays.js";
import { renderNotFound, renderSharePage } from "./share-page.js";

const error = (res, status, message) => res.status(status).json({ error: message });

const requireOwner = (req, res, next) => (isOwner(req) ? next() : error(res, 401, "unauthorized"));

function cors(req, res, next) {
  const allowed = (process.env.CORS_ORIGINS ?? "").split(",");
  if (allowed.includes(req.headers.origin)) {
    res.set({
      "access-control-allow-origin": req.headers.origin,
      "access-control-allow-headers": "authorization, content-type",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE",
      "access-control-allow-credentials": "true",
      vary: "Origin",
    });
  }
  return req.method === "OPTIONS" ? res.sendStatus(204) : next();
}

function createApp() {
  const app = express();
  app.use(cors);
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/bookmarks", async (req, res) => {
    if (req.headers.authorization && !isOwner(req)) return error(res, 401, "unauthorized");
    res.json(await listBookmarks({ includePrivate: isOwner(req) }));
  });

  app.post("/api/bookmarks", requireOwner, async (req, res) => {
    const { url, title, source, created_at } = req.body;
    if (source !== undefined && !SOURCES.includes(source)) return error(res, 400, "invalid source");
    try {
      res.status(201).json(await addBookmark({ url, title, source, createdAt: parseDate(created_at) }));
    } catch {
      error(res, 400, "invalid bookmark");
    }
  });

  app.post("/api/bookmarks/import", requireOwner, async (req, res) => {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length > 500) return error(res, 400, "invalid request");
    res.json(await importBookmarks(items));
  });

  app.patch("/api/bookmarks/:id", requireOwner, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || typeof req.body.is_public !== "boolean") return error(res, 400, "invalid request");
    const row = await setPublic(id, req.body.is_public);
    row ? res.json(row) : error(res, 404, "not found");
  });

  app.delete("/api/bookmarks/:id", requireOwner, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return error(res, 400, "invalid request");
    (await removeBookmark(id)) ? res.sendStatus(204) : error(res, 404, "not found");
  });

  app.post("/api/bookmarks/:id/share", requireOwner, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return error(res, 400, "invalid request");
    const share = await createShare(id);
    share ? res.json(share) : error(res, 404, "not found");
  });

  app.delete("/api/bookmarks/:id/share", requireOwner, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id)) return error(res, 400, "invalid request");
    (await stopShare(id)) ? res.sendStatus(204) : error(res, 404, "not found");
  });

  app.get("/share/:hash", async (req, res) => {
    res.set({
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    const row = SHARE_ID.test(req.params.hash) ? await getShared(req.params.hash) : null;
    if (!row) return res.status(404).type("html").send(renderNotFound());
    res.type("html").send(renderSharePage(row, req.params.hash));
  });

  app.post("/api/session", requireOwner, (_req, res) => {
    res.set("set-cookie", cookieHeader(sessionValue())).sendStatus(204);
  });

  app.delete("/api/session", (_req, res) => {
    res.set("set-cookie", cookieHeader("", 0)).sendStatus(204);
  });

  essayRoutes(app, requireOwner, error);
  boardRoutes(app, requireOwner, error);
  bookRoutes(app, requireOwner, error);
  bookReaderRoutes(app, requireOwner, error);
  mcpRoutes(app);

  app.use((_err, _req, res, _next) => error(res, 400, "invalid request"));

  return app;
}

export async function start({ port }) {
  await ensureSchema();
  await ensureEssaySchema();
  await ensureBoardSchema();
  await ensureBookSchema();
  await ensureBookReaderSchema();
  return new Promise((resolve) => {
    const server = createApp().listen(port, () => resolve(server));
  });
}
