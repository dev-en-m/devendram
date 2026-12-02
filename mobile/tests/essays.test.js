import { describeError, getEssay, listEssays, monthYear, statusLabel } from "../src/essays";
import { request } from "../src/api";

jest.mock("../src/api", () => ({ request: jest.fn() }), { virtual: true });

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
