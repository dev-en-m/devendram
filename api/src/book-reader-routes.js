import { canReceiveEmail, sendBookEmail } from "./book-email.js";
import {
  confirmReader,
  confirmToken,
  readReader,
  readersCsv,
  releaseEmail,
  reserveEmail,
  saveReader,
  visitorMayAsk,
} from "./book-readers.js";
import { findPublished } from "./books.js";

export function bookReaderRoutes(app, requireOwner, error) {
  app.post("/api/books/readers", async (req, res) => {
    const reader = readReader(req.body);
    if (!reader) return error(res, 400, "invalid reader");
    if (!visitorMayAsk(req.get("x-real-ip") ?? req.ip)) return error(res, 429, "too many requests");
    const book = await findPublished(reader.book);
    if (!book) return error(res, 404, "not found");
    if (!(await canReceiveEmail(reader.email))) return error(res, 400, "invalid reader");
    if (!process.env.RESEND_API_KEY || !process.env.API_TOKEN) return error(res, 502, "email not sent");
    const reservation = await reserveEmail(reader.email);
    if (!reservation) return error(res, 429, "too many requests");
    const token = confirmToken(await saveReader(reader));
    if (await sendBookEmail(reader.email, token, `book-email-${reservation}`, book.title)) return res.sendStatus(204);
    await releaseEmail(reservation);
    error(res, 502, "email not sent");
  });

  app.post("/api/books/readers/confirm", async (req, res) => {
    const reader = await confirmReader(req.body?.token);
    const book = reader && (await findPublished(reader.book));
    book ? res.json({ book: book.slug, title: book.title }) : error(res, 400, "invalid link");
  });

  app.get("/api/books/readers", requireOwner, async (_req, res) => {
    res.set("cache-control", "no-store").attachment("book-readers.csv").send(await readersCsv());
  });
}
