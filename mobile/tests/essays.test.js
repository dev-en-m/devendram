import {
  deleteEssay,
  describeError,
  getEssay,
  listEssays,
  monthYear,
  publishEssay,
  saveEssay,
  statusLabel,
  unpublishEssay,
} from "../src/essays";
import { request } from "../src/api";

jest.mock("../src/api", () => ({ request: jest.fn() }));

const reply = (status, data) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });

beforeEach(() => request.mockReset());

test("monthYear uses India time", () => {
  expect(monthYear("2026-12-31T20:00:00Z")).toBe("January 2027");
});

test("statusLabel", () => {
  expect(statusLabel({ published_at: null })).toBe("Draft");
  expect(statusLabel({ published_at: "2026-11-05T00:00:00Z" })).toBe("Published November 2026");
});

test("describeError", () => {
  expect(describeError(new Error("not found"))).toBe("That essay no longer exists.");
  expect(describeError(new Error("x"))).toBe("Something went wrong. Try again.");
});

test("listEssays returns the list", async () => {
  request.mockReturnValue(reply(200, [{ id: 1 }]));
  expect(await listEssays("t")).toEqual([{ id: 1 }]);
  expect(request).toHaveBeenCalledWith("/api/essays", { token: "t" });
});

test("getEssay returns the essay", async () => {
  request.mockReturnValue(reply(200, { id: 2 }));
  expect(await getEssay("t", 2)).toEqual({ id: 2 });
  expect(request).toHaveBeenCalledWith("/api/essays/2", { token: "t" });
});

test.each([
  [401, "unauthorized"],
  [404, "not found"],
  [500, "failed"],
])("maps status %s", async (status, message) => {
  request.mockReturnValue(reply(status, {}));
  await expect(listEssays("t")).rejects.toThrow(message);
});

test.each([
  [400, "invalid"],
  [409, "slug taken"],
])("maps save status %s", async (status, message) => {
  request.mockReturnValue(reply(status, {}));
  await expect(saveEssay("t", { title: "A", body: "" })).rejects.toThrow(message);
});

test("saveEssay creates an essay and leaves out an empty slug", async () => {
  request.mockReturnValue(reply(201, { id: 3 }));
  expect(await saveEssay("t", { id: null, title: "A", body: "b", slug: "" })).toEqual({ id: 3 });
  expect(request).toHaveBeenCalledWith("/api/essays", {
    method: "POST",
    token: "t",
    body: { title: "A", body: "b" },
  });
});

test("saveEssay updates an essay and sends the slug", async () => {
  request.mockReturnValue(reply(200, { id: 3 }));
  await saveEssay("t", { id: 3, title: "A", body: "b", slug: "a" });
  expect(request).toHaveBeenCalledWith("/api/essays/3", {
    method: "PATCH",
    token: "t",
    body: { title: "A", body: "b", slug: "a" },
  });
});

test("publishEssay publishes", async () => {
  request.mockReturnValue(reply(200, { id: 3, published_at: "x" }));
  expect(await publishEssay("t", 3)).toEqual({ id: 3, published_at: "x" });
  expect(request).toHaveBeenCalledWith("/api/essays/3/publish", { method: "POST", token: "t" });
});

test("publishEssay maps 400 to empty", async () => {
  request.mockReturnValue(reply(400, {}));
  await expect(publishEssay("t", 3)).rejects.toThrow("empty");
});

test("unpublishEssay unpublishes", async () => {
  request.mockReturnValue(reply(200, { id: 3, published_at: null }));
  expect(await unpublishEssay("t", 3)).toEqual({ id: 3, published_at: null });
  expect(request).toHaveBeenCalledWith("/api/essays/3/publish", { method: "DELETE", token: "t" });
});

test("deleteEssay deletes", async () => {
  request.mockReturnValue(Promise.resolve({ ok: true, status: 204 }));
  await deleteEssay("t", 3);
  expect(request).toHaveBeenCalledWith("/api/essays/3", { method: "DELETE", token: "t" });
});

test("deleteEssay maps errors", async () => {
  request.mockReturnValue(reply(404, {}));
  await expect(deleteEssay("t", 3)).rejects.toThrow("not found");
});
