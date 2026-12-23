import { readReader, readersCsv, saveReader } from "./book-readers.js";

export function bookReaderRoutes(app, requireOwner, error) {
  app.post("/api/books/readers", async (req, res) => {
    const reader = readReader(req.body);
    if (!reader) return error(res, 400, "invalid reader");
    (await saveReader(reader)) ? res.sendStatus(204) : error(res, 429, "too many requests");
  });

  app.get("/api/books/readers", requireOwner, async (_req, res) => {
    res.set("cache-control", "no-store").attachment("book-readers.csv").send(await readersCsv());
  });
}
