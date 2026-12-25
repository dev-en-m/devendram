import { afterEach, beforeEach, expect, test } from "bun:test";
import { setToken } from "../../lib/api.js";

const originalStorage = globalThis.localStorage;
let load = 0;

beforeEach(() => {
  const store = new Map();
  globalThis.window = new EventTarget();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
});

afterEach(() => {
  delete globalThis.window;
  globalThis.localStorage = originalStorage;
});

async function filters() {
  await import(`../../public/analytics.js?load=${load++}`);
  return [window.vaq, window.siq].map((queue) => {
    const [name, filter] = queue[0];
    expect(name).toBe("beforeSend");
    return filter;
  });
}

test("both filters remove the query and the hash and keep the other fields", async () => {
  for (const filter of await filters()) {
    expect(filter({ type: "pageview", url: "https://devendram.com/books/confirm.html?a=1#secret" })).toEqual({
      type: "pageview",
      url: "https://devendram.com/books/confirm.html",
    });
    expect(filter({ url: "https://devendram.com/#secret?a=1" }).url).toBe("https://devendram.com/");
  }
});

test("both filters drop the visits of the logged in owner", async () => {
  const both = await filters();
  setToken("owner");
  for (const filter of both) expect(filter({ url: "https://devendram.com/" })).toBeNull();
});

test("both filters still remove the hash when storage is blocked", async () => {
  globalThis.localStorage = {
    getItem() {
      throw new Error("blocked");
    },
  };
  for (const filter of await filters()) {
    expect(filter({ url: "https://devendram.com/#secret" })).toEqual({ url: "https://devendram.com/" });
  }
});
