import { pipeline, Readable } from "node:stream";
import express from "express";
import { isOwner } from "./auth.js";
import { confirmedBook } from "./book-readers.js";
import {
  createBook,
  deleteBook,
  findPublished,
  getCover,
  listBooks,
  pdfParts,
  publishBook,
  saveCover,
  savePdf,
  unpublishBook,
  updateBook,
} from "./books.js";
import { SLUG } from "./essay-routes.js";

const PDF = Buffer.from("%PDF-");
const JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const startsWith = (body, start) => Buffer.isBuffer(body) && body.subarray(0, start.length).equals(start);

function readFields({ title, summary, slug } = {}) {
  const fields = { title, summary, slug };
  for (const [name, limit] of [["title", 200], ["summary", 500], ["slug", 80]]) {
    if (fields[name] === undefined) continue;
    if (typeof fields[name] !== "string") return null;
    fields[name] = fields[name].trim();
    if (fields[name].length > limit) return null;
  }
  if (fields.title === "" || (slug !== undefined && !SLUG.test(fields.slug))) return null;
  return fields;
}

export function bookRoutes(app, requireOwner, error) {
  app.param("bookId", (req, res, next, value) => {
    req.bookId = Number(value);
    /^\d{1,9}$/.test(value) ? next() : error(res, 400, "invalid request");
  });
  const found = (res, row) => (row ? res.json(row) : error(res, 404, "not found"));

  app.get("/api/books", async (req, res) => {
    if (req.headers.authorization && !isOwner(req)) return error(res, 401, "unauthorized");
    res.json(await listBooks({ drafts: isOwner(req) }));
  });

  app.post("/api/books", requireOwner, async (req, res) => {
    const fields = readFields(req.body);
    if (!fields?.title) return error(res, 400, "invalid book");
    const book = await createBook(fields);
    book ? res.status(201).json(book) : error(res, 409, "slug taken");
  });

  app.patch("/api/books/:bookId", requireOwner, async (req, res) => {
    const fields = readFields(req.body);
    if (!fields || fields.summary === "") return error(res, 400, "invalid book");
    found(res, await updateBook(req.bookId, fields));
  });

  app.delete("/api/books/:bookId", requireOwner, async (req, res) => {
    (await deleteBook(req.bookId)) ? res.sendStatus(204) : error(res, 404, "not found");
  });

  app.post("/api/books/:bookId/pdf", requireOwner, express.raw({ type: "application/pdf", limit: "15mb" }), async (req, res) => {
    const pages = Number(req.query.pages);
    if (!startsWith(req.body, PDF) || !Number.isInteger(pages) || pages < 1 || pages > 2000) return error(res, 400, "invalid pdf");
    found(res, await savePdf(req.bookId, req.body, pages));
  });

  app.post("/api/books/:bookId/cover", requireOwner, express.raw({ type: "image/jpeg", limit: "300kb" }), async (req, res) => {
    if (!startsWith(req.body, JPEG)) return error(res, 400, "invalid cover");
    found(res, await saveCover(req.bookId, req.body));
  });

  app.post("/api/books/:bookId/publish", requireOwner, async (req, res) => {
    const book = await publishBook(req.bookId);
    if (book && !book.published_at) return error(res, 400, "not ready");
    found(res, book);
  });

  app.delete("/api/books/:bookId/publish", requireOwner, async (req, res) => found(res, await unpublishBook(req.bookId)));

  app.get("/api/books/:slug/cover", async (req, res) => {
    const cover = await getCover(req.params.slug);
    if (!cover) return error(res, 404, "not found");
    res.set({ "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" }).type("jpeg").send(cover);
  });

  app.get("/api/books/pdf", async (req, res) => {
    const reader = await confirmedBook(req.query.token);
    const book = reader && (await findPublished(reader.book));
    if (!book) return error(res, 400, "invalid link");
    res.set({
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${book.slug}.pdf"`,
      "content-length": String(book.size),
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    });
    pipeline(Readable.from(pdfParts(book)), res, () => {});
  });
}
