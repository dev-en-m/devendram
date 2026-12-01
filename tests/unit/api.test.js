import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { clearToken, createShare, getToken, listBookmarks, removeBookmark, setPublic, setToken, stopShare } from "../../lib/api.js";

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
