import { beforeEach, describe, expect, test } from "bun:test";
import { db } from "../src/db.js";
import {
  addBookmark,
  createShare,
  getShared,
  stopShare,
  importBookmarks,
  parseDate,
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

describe("parseDate", () => {
  test("accepts ISO strings and millisecond numbers", () => {
    expect(parseDate("2020-01-02T03:04:05Z")).toEqual(new Date("2020-01-02T03:04:05Z"));
    expect(parseDate(1577934245000)).toEqual(new Date(1577934245000));
  });
  test("returns null for a missing value", () => {
    expect(parseDate(undefined)).toBeNull();
    expect(parseDate(null)).toBeNull();
  });
  test("rejects a bad date and a date in the future", () => {
    expect(() => parseDate("nope")).toThrow("invalid date");
    expect(() => parseDate(Date.now() + 3 * 86400000)).toThrow("invalid date");
  });
});

describe("dates on save", () => {
  test("keeps the date that the caller gives", async () => {
    const row = await addBookmark({ url: "https://example.com/old", createdAt: new Date("2020-05-05T00:00:00Z") });
    expect(row.created_at).toEqual(new Date("2020-05-05T00:00:00Z"));
  });
  test("a repeat with an older date moves the date back, a newer date does not", async () => {
    await addBookmark({ url: "https://example.com/a", createdAt: new Date("2021-01-01T00:00:00Z") });
    const older = await addBookmark({ url: "https://example.com/a", createdAt: new Date("2020-01-01T00:00:00Z") });
    expect(older.created_at).toEqual(new Date("2020-01-01T00:00:00Z"));
    const newer = await addBookmark({ url: "https://example.com/a", createdAt: new Date("2023-01-01T00:00:00Z") });
    expect(newer.created_at).toEqual(new Date("2020-01-01T00:00:00Z"));
  });
});

describe("importBookmarks", () => {
  test("saves many items with their dates, privately", async () => {
    const result = await importBookmarks([
      { url: "https://example.com/1", title: "One", created_at: "2019-01-01T00:00:00Z" },
      { url: "https://example.com/2", title: "Two", source: "x", created_at: 1577934245000 },
      { url: "https://example.com/3" },
    ]);
    expect(result).toEqual({ saved: 3, skipped: 0, added: 3 });
    const rows = await listBookmarks({ includePrivate: true });
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.is_public === false)).toBe(true);
    expect(rows.find((r) => r.url.endsWith("/1")).created_at).toEqual(new Date("2019-01-01T00:00:00Z"));
    expect(rows.find((r) => r.url.endsWith("/2")).source).toBe("x");
  });
  test("skips bad urls, bad sources, and bad dates", async () => {
    const result = await importBookmarks([
      { url: "javascript:alert(1)" },
      { url: "https://example.com/a", source: "evil" },
      { url: "https://example.com/b", created_at: "nope" },
      { url: "https://example.com/ok" },
    ]);
    expect(result).toEqual({ saved: 1, skipped: 3, added: 1 });
  });
  test("merges a repeated link inside one batch and keeps the oldest date", async () => {
    const result = await importBookmarks([
      { url: "https://example.com/a#x", title: "Late", created_at: "2022-01-01T00:00:00Z" },
      { url: "https://example.com/a", title: "Early", created_at: "2020-01-01T00:00:00Z" },
    ]);
    expect(result).toEqual({ saved: 1, skipped: 0, added: 1 });
    const [row] = await listBookmarks({ includePrivate: true });
    expect(row.created_at).toEqual(new Date("2020-01-01T00:00:00Z"));
  });
  test("running the same import twice creates no duplicates and keeps visibility", async () => {
    const items = [{ url: "https://example.com/a", title: "A", created_at: "2020-01-01T00:00:00Z" }];
    await importBookmarks(items);
    const [row] = await listBookmarks({ includePrivate: true });
    await setPublic(row.id, true);
    await importBookmarks(items);
    const rows = await listBookmarks({ includePrivate: true });
    expect(rows).toHaveLength(1);
    expect(rows[0].is_public).toBe(true);
  });
  test("reports only the new links as added", async () => {
    await importBookmarks([{ url: "https://example.com/a" }, { url: "https://example.com/b" }]);
    const result = await importBookmarks([
      { url: "https://example.com/a" },
      { url: "https://example.com/b" },
      { url: "https://example.com/c" },
    ]);
    expect(result).toEqual({ saved: 3, skipped: 0, added: 1 });
  });
  test("a known link gets the older date from a later import", async () => {
    await importBookmarks([{ url: "https://x.com/u/status/1", source: "x" }]);
    await importBookmarks([{ url: "https://x.com/u/status/1", source: "x", created_at: "2021-05-05T00:00:00Z" }]);
    const [row] = await listBookmarks({ includePrivate: true });
    expect(row.created_at).toEqual(new Date("2021-05-05T00:00:00Z"));
  });
  test("an empty list saves nothing", async () => {
    expect(await importBookmarks([])).toEqual({ saved: 0, skipped: 0, added: 0 });
  });
});

describe("sharing", () => {
  const day = 86400000;

  test("createShare makes a 12 character link that expires in 7 days", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    const now = new Date("2026-12-01T00:00:00Z");
    const share = await createShare(row.id, now);
    expect(share.share_id).toMatch(/^[A-Za-z0-9_-]{12}$/);
    expect(share.share_expires_at).toEqual(new Date(now.getTime() + 7 * day));
  });

  test("createShare returns the same link while it is active, and a new link after it expires", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    const now = new Date("2026-12-01T00:00:00Z");
    const first = await createShare(row.id, now);
    const again = await createShare(row.id, new Date(now.getTime() + 3 * day));
    expect(again).toEqual(first);
    const later = await createShare(row.id, new Date(now.getTime() + 8 * day));
    expect(later.share_id).not.toBe(first.share_id);
    expect(later.share_expires_at).toEqual(new Date(now.getTime() + 15 * day));
  });

  test("createShare returns null for an unknown id", async () => {
    expect(await createShare(9999)).toBeNull();
  });

  test("getShared finds an active link only", async () => {
    const row = await addBookmark({ url: "https://example.com/a", title: "A" });
    const now = new Date("2026-12-01T00:00:00Z");
    const { share_id } = await createShare(row.id, now);
    expect(await getShared(share_id, now)).toMatchObject({ url: "https://example.com/a", title: "A" });
    expect(await getShared(share_id, new Date(now.getTime() + 8 * day))).toBeNull();
    expect(await getShared("doesnotexist", now)).toBeNull();
  });

  test("getShared uses the current time by default", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    const { share_id } = await createShare(row.id);
    expect(await getShared(share_id)).not.toBeNull();
  });

  test("a private item can be shared and stays private", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    const { share_id } = await createShare(row.id);
    expect((await getShared(share_id)).url).toBe("https://example.com/a");
    expect(await listBookmarks({ includePrivate: false })).toEqual([]);
  });

  test("stopShare ends the link and reports whether the item exists", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    const { share_id } = await createShare(row.id);
    expect(await stopShare(row.id)).toBe(true);
    expect(await getShared(share_id)).toBeNull();
    expect(await stopShare(9999)).toBe(false);
  });

  test("the owner list shows an active link, the visitor list never shows share fields", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    await setPublic(row.id, true);
    const { share_id } = await createShare(row.id);
    const [owner] = await listBookmarks({ includePrivate: true });
    expect(owner.share_id).toBe(share_id);
    const [visitor] = await listBookmarks({ includePrivate: false });
    expect("share_id" in visitor).toBe(false);
    expect("share_expires_at" in visitor).toBe(false);
  });

  test("the owner list hides an expired link", async () => {
    const row = await addBookmark({ url: "https://example.com/a" });
    await createShare(row.id, new Date("2020-01-01T00:00:00Z"));
    const [owner] = await listBookmarks({ includePrivate: true });
    expect(owner.share_id).toBeNull();
    expect(owner.share_expires_at).toBeNull();
  });
});
