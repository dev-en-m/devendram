import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  bookPdf,
  clearToken,
  confirmReader,
  createCard,
  createShare,
  deleteBook,
  deleteCard,
  deleteEssay,
  endSession,
  ensureSession,
  getEssay,
  getToken,
  listBoard,
  listBookmarks,
  listBooks,
  listPublicBookmarks,
  moveCard,
  listEssays,
  publicBooks,
  publishBook,
  publishEssay,
  removeBookmark,
  saveBook,
  saveBookFiles,
  saveEssay,
  saveReader,
  setPublic,
  setToken,
  startSession,
  stopShare,
  unpublishBook,
  unpublishEssay,
  updateCard,
} from "../../lib/api.js";

let calls;
let responses;

beforeEach(() => {
  calls = [];
  responses = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return responses.shift() ?? { ok: true, status: 200, json: async () => [] };
  };
});

afterEach(() => {
  delete globalThis.localStorage;
  delete globalThis.sessionStorage;
  delete globalThis.window;
  delete process.env.NEXT_PUBLIC_API_URL;
});

describe("listBookmarks", () => {
  test("uses the default api url and sends no header without a token", async () => {
    responses.push({ ok: true, status: 200, json: async () => [{ id: 1 }] });
    expect(await listBookmarks(null)).toEqual([{ id: 1 }]);
    expect(calls[0].url).toBe("https://api.devendram.com/api/bookmarks");
    expect(calls[0].init.headers.authorization).toBeUndefined();
  });
  test("sends the bearer token and uses the configured url", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://api.test";
    await listBookmarks("tok");
    expect(calls[0].url).toBe("http://api.test/api/bookmarks");
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
  });
  test("throws unauthorized on 401 and failed on other errors", async () => {
    responses.push({ ok: false, status: 401 }, { ok: false, status: 500 });
    await expect(listBookmarks("bad")).rejects.toThrow("unauthorized");
    await expect(listBookmarks("tok")).rejects.toThrow("failed");
  });
});

describe("listPublicBookmarks", () => {
  test("returns the public rows without a token", async () => {
    responses.push({ ok: true, status: 200, json: async () => [{ id: 1 }] });
    expect(await listPublicBookmarks()).toEqual([{ id: 1 }]);
    expect(calls[0].init.headers.authorization).toBeUndefined();
  });
  test("returns null when the api fails or is not reachable", async () => {
    responses.push({ ok: false, status: 500 });
    expect(await listPublicBookmarks()).toBeNull();
    globalThis.fetch = async () => {
      throw new Error("offline");
    };
    expect(await listPublicBookmarks()).toBeNull();
  });
});

describe("changes", () => {
  test("setPublic sends a PATCH with a json body", async () => {
    expect(await setPublic("tok", 7, true)).toBe(true);
    expect(calls[0].url).toBe("https://api.devendram.com/api/bookmarks/7");
    expect(calls[0].init).toMatchObject({ method: "PATCH", body: '{"is_public":true}' });
    expect(calls[0].init.headers["content-type"]).toBe("application/json");
  });
  test("removeBookmark sends a DELETE and reports failure", async () => {
    responses.push({ ok: false, status: 404 });
    expect(await removeBookmark("tok", 7)).toBe(false);
    expect(calls[0].init.method).toBe("DELETE");
    expect(calls[0].init.body).toBeUndefined();
  });
});

describe("share calls", () => {
  test("createShare posts and returns the link data", async () => {
    responses.push({ ok: true, status: 200, json: async () => ({ share_id: "abc123abc123", share_expires_at: "2026-12-08T00:00:00Z" }) });
    expect(await createShare("tok", 7)).toEqual({ share_id: "abc123abc123", share_expires_at: "2026-12-08T00:00:00Z" });
    expect(calls[0].url).toBe("https://api.devendram.com/api/bookmarks/7/share");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
  });
  test("createShare throws when the server refuses", async () => {
    responses.push({ ok: false, status: 404 });
    await expect(createShare("tok", 7)).rejects.toThrow("failed");
  });
  test("stopShare sends a DELETE and reports the result", async () => {
    expect(await stopShare("tok", 7)).toBe(true);
    expect(calls[0].url).toBe("https://api.devendram.com/api/bookmarks/7/share");
    expect(calls[0].init.method).toBe("DELETE");
    responses.push({ ok: false, status: 404 });
    expect(await stopShare("tok", 8)).toBe(false);
  });
});

describe("book calls", () => {
  const ok = (data) => ({ ok: true, status: 200, json: async () => data });
  const sent = () => calls.map(({ url, init }) => [init.method, url.replace("https://api.devendram.com/api/books", ""), init.body]);

  test("list, publish, unpublish, and delete use the token", async () => {
    responses.push(ok([{ id: 1 }]), ok({ id: 1 }), ok({ id: 1 }), ok());
    expect(await listBooks("tok")).toEqual([{ id: 1 }]);
    await publishBook("tok", 1);
    await unpublishBook("tok", 1);
    await deleteBook("tok", 1);
    expect(sent()).toEqual([["GET", "", undefined], ["POST", "/1/publish", undefined], ["DELETE", "/1/publish", undefined], ["DELETE", "/1", undefined]]);
    expect(calls.every((c) => c.init.headers.authorization === "Bearer tok")).toBe(true);
  });

  test("publicBooks adds the cover address, and gives null when the API does not answer", async () => {
    responses.push(ok([{ slug: "one", updated_at: "2026-12-01T00:00:00Z" }]), { ok: false, status: 404 });
    expect(await publicBooks()).toEqual([
      { slug: "one", updated_at: "2026-12-01T00:00:00Z", cover: "https://api.devendram.com/api/books/one/cover?v=1796083200000" },
    ]);
    expect(calls[0].init.headers.authorization).toBeUndefined();
    expect(await publicBooks()).toBeNull();
  });

  test("bookPdf gives the address of the PDF for a reader", () => {
    expect(bookPdf("1.2.a b")).toBe("https://api.devendram.com/api/books/pdf?token=1.2.a%20b");
  });

  test("saveBook sends the slug only for a new book that has one", async () => {
    const book = { title: "T", summary: "S", slug: "t" };
    await saveBook("tok", book);
    await saveBook("tok", { ...book, slug: "" });
    await saveBook("tok", { ...book, id: 5 });
    const text = { title: "T", summary: "S" };
    expect(sent()).toEqual([["POST", "", JSON.stringify(book)], ["POST", "", JSON.stringify(text)], ["PATCH", "/5", JSON.stringify(text)]]);
  });

  test("saveBookFiles sends the PDF, then the cover", async () => {
    responses.push(ok({ id: 5 }), ok({ id: 5, pages: 3 }));
    expect(await saveBookFiles("tok", 5, { file: "pdf", pages: 3, cover: "jpg" })).toEqual({ id: 5, pages: 3 });
    expect(sent()).toEqual([["POST", "/5/pdf?pages=3", "pdf"], ["POST", "/5/cover", "jpg"]]);
    expect(calls.map((c) => c.init.headers["content-type"])).toEqual(["application/pdf", "image/jpeg"]);
  });

  test("a refused file and a book that is not ready have their own errors", async () => {
    responses.push({ ok: false, status: 400 }, { ok: false, status: 400 }, { ok: false, status: 409 });
    await expect(saveBookFiles("tok", 5, {})).rejects.toThrow("bad file");
    await expect(publishBook("tok", 5)).rejects.toThrow("not ready");
    await expect(saveBook("tok", {})).rejects.toThrow("slug taken");
  });
});

describe("essay calls", () => {
  const ok = (data, status = 200) => ({ ok: true, status, json: async () => data });
  const fail = (status) => ({ ok: false, status });

  test("listEssays and getEssay read with the token", async () => {
    responses.push(ok([{ id: 1 }]), ok({ id: 1, body: "x" }));
    expect(await listEssays("tok")).toEqual([{ id: 1 }]);
    expect(await getEssay("tok", 1)).toEqual({ id: 1, body: "x" });
    expect(calls.map((c) => c.url)).toEqual([
      "https://api.devendram.com/api/essays",
      "https://api.devendram.com/api/essays/1",
    ]);
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
  });

  test("saveEssay posts a new essay and patches a saved one, and skips an empty slug", async () => {
    responses.push(ok({ id: 5 }, 201), ok({ id: 5 }));
    await saveEssay("tok", { title: "T", body: "B", slug: "" });
    await saveEssay("tok", { id: 5, title: "T2", body: "B2", slug: "t2" });
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].url).toBe("https://api.devendram.com/api/essays");
    expect(JSON.parse(calls[0].init.body)).toEqual({ title: "T", body: "B" });
    expect(calls[1].init.method).toBe("PATCH");
    expect(calls[1].url).toBe("https://api.devendram.com/api/essays/5");
    expect(JSON.parse(calls[1].init.body)).toEqual({ title: "T2", body: "B2", slug: "t2" });
  });

  test("publish, unpublish, and delete use the right paths", async () => {
    responses.push(ok({ id: 5 }), ok({ id: 5 }), { ok: true, status: 204 });
    await publishEssay("tok", 5);
    await unpublishEssay("tok", 5);
    await deleteEssay("tok", 5);
    expect(calls.map((c) => `${c.init.method} ${c.url.replace("https://api.devendram.com", "")}`)).toEqual([
      "POST /api/essays/5/publish",
      "DELETE /api/essays/5/publish",
      "DELETE /api/essays/5",
    ]);
  });

  test("turns error statuses into short error names", async () => {
    responses.push(fail(401), fail(409), fail(400), fail(404), fail(500));
    await expect(listEssays("tok")).rejects.toThrow("unauthorized");
    await expect(saveEssay("tok", { title: "T", body: "" })).rejects.toThrow("slug taken");
    await expect(saveEssay("tok", { title: "T", body: "" })).rejects.toThrow("invalid");
    await expect(getEssay("tok", 9)).rejects.toThrow("not found");
    await expect(deleteEssay("tok", 9)).rejects.toThrow("failed");
  });

  test("a 400 on publish means the essay has no text", async () => {
    responses.push(fail(400));
    await expect(publishEssay("tok", 5)).rejects.toThrow("empty");
  });
});

describe("owner session", () => {
  const memory = () => {
    const store = {};
    return { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] };
  };

  test("startSession posts with the token and cookies", async () => {
    expect(await startSession("tok")).toBe(true);
    expect(calls[0].url).toBe("https://api.devendram.com/api/session");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.credentials).toBe("include");
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
  });

  test("startSession reports a refusal or a network failure as false", async () => {
    responses.push({ ok: false, status: 401 });
    expect(await startSession("bad")).toBe(false);
    globalThis.fetch = async () => {
      throw new TypeError("offline");
    };
    expect(await startSession("tok")).toBe(false);
  });

  test("endSession sends a DELETE with cookies, clears the flag, and ignores a failure", async () => {
    globalThis.sessionStorage = memory();
    sessionStorage.setItem("gems_session", "1");
    await endSession();
    expect(calls[0].init.method).toBe("DELETE");
    expect(calls[0].init.credentials).toBe("include");
    expect(sessionStorage.getItem("gems_session")).toBeNull();
    globalThis.fetch = async () => {
      throw new TypeError("offline");
    };
    await expect(endSession()).resolves.toBeUndefined();
  });

  test("ensureSession starts once per browser session", async () => {
    globalThis.sessionStorage = memory();
    await ensureSession("tok");
    await ensureSession("tok");
    expect(calls).toHaveLength(1);
    expect(sessionStorage.getItem("gems_session")).toBe("1");
  });

  test("ensureSession with force starts again", async () => {
    globalThis.sessionStorage = memory();
    await ensureSession("tok");
    await ensureSession("tok", { force: true });
    expect(calls).toHaveLength(2);
  });

  test("ensureSession does not set the flag when the start fails", async () => {
    globalThis.sessionStorage = memory();
    responses.push({ ok: false, status: 401 });
    await ensureSession("tok");
    expect(sessionStorage.getItem("gems_session")).toBeNull();
  });

  test("ensureSession works without session storage", async () => {
    await ensureSession("tok");
    await ensureSession("tok");
    expect(calls).toHaveLength(2);
  });
});

describe("auth change event", () => {
  test("setToken and clearToken tell the page", () => {
    const events = [];
    globalThis.window = { dispatchEvent: (e) => events.push(e.type) };
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    setToken("abc");
    clearToken();
    expect(events).toEqual(["gems-auth", "gems-auth"]);
  });
});

describe("token storage", () => {
  test("saves, reads, and clears the token", () => {
    const store = {};
    globalThis.localStorage = {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => (store[k] = v),
      removeItem: (k) => delete store[k],
    };
    expect(getToken()).toBeNull();
    setToken("abc");
    expect(getToken()).toBe("abc");
    clearToken();
    expect(getToken()).toBeNull();
  });
  test("works without storage", () => {
    expect(getToken()).toBeNull();
    expect(() => setToken("abc")).not.toThrow();
    expect(() => clearToken()).not.toThrow();
  });
});

describe("board calls", () => {
  const ok = (data, status = 200) => ({ ok: true, status, json: async () => data });
  const line = (c) => `${c.init.method ?? "GET"} ${c.url.replace("https://api.devendram.com", "")}`;

  test("listBoard reads with the token", async () => {
    responses.push(ok([{ id: 1 }]));
    expect(await listBoard("tok")).toEqual([{ id: 1 }]);
    expect(line(calls[0])).toBe("GET /api/board");
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
  });

  test("create, update, move, and delete use the right paths and bodies", async () => {
    responses.push(ok({ id: 5 }, 201), ok({ id: 5 }), ok({ id: 5 }), { ok: true, status: 204 });
    await createCard("tok", { col: "todo", title: "T", index: 0 });
    await updateCard("tok", 5, { title: "T2" });
    await moveCard("tok", 5, "done", 2);
    await deleteCard("tok", 5);
    expect(calls.map(line)).toEqual(["POST /api/board", "PATCH /api/board/5", "PATCH /api/board/5/move", "DELETE /api/board/5"]);
    expect(JSON.parse(calls[0].init.body)).toEqual({ col: "todo", title: "T", index: 0 });
    expect(JSON.parse(calls[2].init.body)).toEqual({ col: "done", index: 2 });
  });

  test("turns error statuses into short error names", async () => {
    responses.push({ ok: false, status: 401 }, { ok: false, status: 404 });
    await expect(listBoard("tok")).rejects.toThrow("unauthorized");
    await expect(deleteCard("tok", 9)).rejects.toThrow("not found");
  });
});

describe("saveReader", () => {
  test("posts the email and the book without a token, with a time limit", async () => {
    await saveReader("a@example.com", "lead-flow");
    const { url, init } = calls[0];
    expect(url).toBe("https://api.devendram.com/api/books/readers");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "content-type": "application/json" });
    expect(JSON.parse(init.body)).toEqual({ email: "a@example.com", book: "lead-flow" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  test("reports a refused email, a limit, and an email that did not go out", async () => {
    for (const [status, message] of [[400, "invalid"], [429, "limit"], [502, "failed"]]) {
      responses = [{ ok: false, status }];
      await expect(saveReader("a@b", "lead-flow")).rejects.toThrow(message);
    }
  });
});

describe("confirmReader", () => {
  test("posts the token and gives the book", async () => {
    responses = [{ ok: true, status: 200, json: async () => ({ book: "lead-flow" }) }];
    expect(await confirmReader("1.2.abc")).toEqual({ book: "lead-flow" });
    const { url, init } = calls[0];
    expect(url).toBe("https://api.devendram.com/api/books/readers/confirm");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ token: "1.2.abc" });
  });

  test("reports a link that the API refuses", async () => {
    responses = [{ ok: false, status: 400 }];
    await expect(confirmReader("x")).rejects.toThrow("invalid");
  });
});
