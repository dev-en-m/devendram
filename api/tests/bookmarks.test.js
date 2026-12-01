import { beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import {
  addBookmark,
  ensureSchema,
  listBookmarks,
  normalizeUrl,
  removeBookmark,
  setPublic,
} from "../src/bookmarks.js";

beforeEach(async () => {
  await ensureSchema();
  await db()`truncate bookmarks restart identity`;
});

describe("normalizeUrl", () => {
  test("strips hash, tracking params, and trailing slash", () => {
    expect(normalizeUrl("https://example.com/a/?utm_source=x&id=1#top")).toBe("https://example.com/a?id=1");
  });
  test("maps twitter.com to x.com", () => {
    expect(normalizeUrl("https://twitter.com/u/status/1")).toBe("https://x.com/u/status/1");
    expect(normalizeUrl("https://mobile.twitter.com/u/status/1")).toBe("https://x.com/u/status/1");
  });
  test("keeps the root path", () => {
    expect(normalizeUrl("https://example.com/")).toBe("https://example.com/");
  });
  test("rejects non-http urls", () => {
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow("invalid url");
    expect(() => normalizeUrl("not a url")).toThrow("invalid url");
  });
});

describe("bookmarks", () => {
  test("adds a private bookmark by default", async () => {
    const row = await addBookmark({ url: "https://example.com/a", title: "A", source: "chrome" });
    expect(row).toMatchObject({ url: "https://example.com/a", title: "A", source: "chrome", is_public: false });
  });

  test("defaults the source to chrome and title to empty", async () => {
    const row = await addBookmark({ url: "https://example.com/b" });
    expect(row).toMatchObject({ title: "", source: "chrome" });
  });

  test("a repeated url keeps one row and keeps the old date", async () => {
    const first = await addBookmark({ url: "https://example.com/a#x", title: "Old" });
    const second = await addBookmark({ url: "https://example.com/a", title: "New" });
    expect(second.id).toBe(first.id);
    expect(second.title).toBe("New");
    expect(second.created_at).toEqual(first.created_at);
    expect(await listBookmarks({ includePrivate: true })).toHaveLength(1);
  });

  test("a repeat with an empty title keeps the old title", async () => {
    await addBookmark({ url: "https://example.com/a", title: "Keep" });
    const row = await addBookmark({ url: "https://example.com/a", title: "" });
    expect(row.title).toBe("Keep");
  });

  test("lists newest first and hides private items for visitors", async () => {
    await addBookmark({ url: "https://example.com/1" });
    const two = await addBookmark({ url: "https://example.com/2" });
    await addBookmark({ url: "https://example.com/3" });
    await setPublic(two.id, true);
    const all = await listBookmarks({ includePrivate: true });
    expect(all.map((r) => r.url)).toEqual([
      "https://example.com/3",
      "https://example.com/2",
      "https://example.com/1",
    ]);
    const visible = await listBookmarks({ includePrivate: false });
    expect(visible.map((r) => r.url)).toEqual(["https://example.com/2"]);
  });

  test("setPublic returns the row, or null for an unknown id", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    expect((await setPublic(row.id, true)).is_public).toBe(true);
    expect(await setPublic(9999, true)).toBeNull();
  });

  test("removeBookmark reports whether a row was removed", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    expect(await removeBookmark(row.id)).toBe(true);
    expect(await removeBookmark(row.id)).toBe(false);
  });
});
