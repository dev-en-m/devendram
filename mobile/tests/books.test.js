import { coverUrl, deleteBook, listBooks, publishBook, saveBook, unpublishBook } from "../src/books";
import { request } from "../src/api";

jest.mock("../src/api", () => ({ request: jest.fn(), base: () => "https://api.test" }));

const reply = (status, data) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });

beforeEach(() => request.mockReset());

test("listBooks returns the list with drafts", async () => {
  request.mockReturnValue(reply(200, [{ id: 1 }]));
  expect(await listBooks("t")).toEqual([{ id: 1 }]);
  expect(request).toHaveBeenCalledWith("/api/books", { token: "t" });
});

test("saveBook sends only the title and the summary", async () => {
  request.mockReturnValue(reply(200, { id: 1 }));
  await saveBook("t", 1, { title: "A", summary: "B" });
  expect(request).toHaveBeenCalledWith("/api/books/1", { method: "PATCH", token: "t", body: { title: "A", summary: "B" } });
});

test("publishBook publishes and explains a book that is not ready", async () => {
  request.mockReturnValueOnce(reply(200, { id: 1 }));
  await publishBook("t", 1);
  expect(request).toHaveBeenCalledWith("/api/books/1/publish", { method: "POST", token: "t" });
  request.mockReturnValueOnce(reply(400, {}));
  await expect(publishBook("t", 1)).rejects.toThrow("not ready");
});

test("unpublishBook unpublishes", async () => {
  request.mockReturnValue(reply(200, { id: 1 }));
  await unpublishBook("t", 1);
  expect(request).toHaveBeenCalledWith("/api/books/1/publish", { method: "DELETE", token: "t" });
});

test("deleteBook deletes and maps errors", async () => {
  request.mockReturnValueOnce(Promise.resolve({ ok: true, status: 204 }));
  await deleteBook("t", 1);
  expect(request).toHaveBeenCalledWith("/api/books/1", { method: "DELETE", token: "t" });
  request.mockReturnValueOnce(reply(404, {}));
  await expect(deleteBook("t", 1)).rejects.toThrow("not found");
});

test("only a published book has a cover address, and it changes with the book", () => {
  const book = { slug: "a-book", published_at: "2026-12-01T00:00:00Z", updated_at: "1970-01-01T00:00:01Z" };
  expect(coverUrl(book)).toBe("https://api.test/api/books/a-book/cover?v=1000");
  expect(coverUrl({ ...book, published_at: null })).toBeNull();
});
