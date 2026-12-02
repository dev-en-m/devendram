import { base, request } from "../src/api";

beforeEach(() => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: true }));
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
});

test("base uses the default host", () => {
  expect(base()).toBe("https://api.devendram.com");
});

test("base uses the env override", () => {
  process.env.EXPO_PUBLIC_API_URL = "http://api.test";
  expect(base()).toBe("http://api.test");
});

test("request sends a plain GET", async () => {
  await request("/api/bookmarks");
  expect(fetch).toHaveBeenCalledWith("https://api.devendram.com/api/bookmarks", {
    method: "GET",
    headers: {},
    body: undefined,
  });
});

test("request sends the token and a JSON body", async () => {
  await request("/api/essays", { method: "POST", token: "t", body: { a: 1 } });
  expect(fetch).toHaveBeenCalledWith("https://api.devendram.com/api/essays", {
    method: "POST",
    headers: { authorization: "Bearer t", "content-type": "application/json" },
    body: '{"a":1}',
  });
});
