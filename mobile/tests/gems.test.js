import { request } from "../src/api";
import { createShare, dayLabel, groupByDay, listBookmarks, removeBookmark, setPublic, shareUrl, stopShare } from "../src/gems";

jest.mock("../src/api", () => ({ request: jest.fn() }), { virtual: true });

const res = (status, json) => ({ status, ok: status >= 200 && status < 300, json: async () => json });

beforeEach(() => jest.clearAllMocks());

test("listBookmarks returns the rows", async () => {
  request.mockResolvedValue(res(200, [{ id: 1 }]));
  expect(await listBookmarks("t")).toEqual([{ id: 1 }]);
  expect(request).toHaveBeenCalledWith("/api/bookmarks", { token: "t" });
});

test("listBookmarks throws unauthorized on 401", async () => {
  request.mockResolvedValue(res(401));
  await expect(listBookmarks("t")).rejects.toThrow("unauthorized");
});

test("listBookmarks throws failed on other errors", async () => {
  request.mockResolvedValue(res(500));
  await expect(listBookmarks("t")).rejects.toThrow("failed");
});

test("setPublic patches and returns ok", async () => {
  request.mockResolvedValue(res(200));
  expect(await setPublic("t", 3, true)).toBe(true);
  expect(request).toHaveBeenCalledWith("/api/bookmarks/3", { method: "PATCH", token: "t", body: { is_public: true } });
});

test("removeBookmark deletes and returns ok", async () => {
  request.mockResolvedValue(res(500));
  expect(await removeBookmark("t", 3)).toBe(false);
  expect(request).toHaveBeenCalledWith("/api/bookmarks/3", { method: "DELETE", token: "t" });
});

test("createShare returns the share", async () => {
  request.mockResolvedValue(res(200, { share_id: "abc" }));
  expect(await createShare("t", 3)).toEqual({ share_id: "abc" });
  expect(request).toHaveBeenCalledWith("/api/bookmarks/3/share", { method: "POST", token: "t" });
});

test("createShare throws on failure", async () => {
  request.mockResolvedValue(res(500));
  await expect(createShare("t", 3)).rejects.toThrow("failed");
});

test("stopShare deletes the share", async () => {
  request.mockResolvedValue(res(200));
  expect(await stopShare("t", 3)).toBe(true);
  expect(request).toHaveBeenCalledWith("/api/bookmarks/3/share", { method: "DELETE", token: "t" });
});

test("shareUrl builds the public link", () => {
  expect(shareUrl("abc")).toBe("https://devendram.com/gems/abc");
});

test("groupByDay groups by India date and keeps the order", () => {
  const rows = [
    { id: 3, created_at: "2026-12-01T20:00:00Z" },
    { id: 2, created_at: "2026-12-01T10:00:00Z" },
    { id: 1, created_at: "2026-11-30T10:00:00Z" },
  ];
  expect(groupByDay(rows).map(([day, items]) => [day, items.map((r) => r.id)])).toEqual([
    ["2026-12-02", [3]],
    ["2026-12-01", [2]],
    ["2026-11-30", [1]],
  ]);
  expect(groupByDay([])).toEqual([]);
});

test("dayLabel formats a day", () => {
  expect(dayLabel("2026-12-01")).toBe("December 1, 2026");
});
