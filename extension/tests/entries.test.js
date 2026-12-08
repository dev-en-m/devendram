import { afterEach, expect, test } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => readFileSync(join(root, name), "utf8");

afterEach(() => {
  delete globalThis.chrome;
  delete globalThis.document;
  delete globalThis.window;
  delete globalThis.location;
});

function fakeListeners() {
  const added = [];
  const hook = { addListener: (fn) => added.push(fn) };
  return { added, hook };
}

test("background.js registers every listener", async () => {
  const lists = Object.fromEntries(["created", "message", "startup", "installed", "alarm"].map((k) => [k, fakeListeners()]));
  const created = [];
  globalThis.chrome = {
    bookmarks: { onCreated: lists.created.hook },
    runtime: { onMessage: lists.message.hook, onStartup: lists.startup.hook, onInstalled: lists.installed.hook },
    alarms: { create: (...args) => created.push(args), onAlarm: lists.alarm.hook },
    storage: { local: { get: async () => ({}), set: async () => {} } },
  };
  await import("../background.js");
  for (const { added } of Object.values(lists)) expect(added).toHaveLength(1);
  expect(created).toEqual([["flush", { periodInMinutes: 15 }]]);
});

test("x-loader.js listens for clicks, forwards a bookmark, and starts a fresh import and a quiet sync on the bookmarks page", async () => {
  const listeners = [];
  const sent = [];
  const articles = [
    {
      querySelector: (sel) => (sel.includes("removeBookmark") ? {} : null),
      querySelectorAll: () => [{ getAttribute: () => "/u/status/9" }],
    },
  ];
  globalThis.document = {
    addEventListener: (...args) => listeners.push(args),
    querySelectorAll: () => articles,
    createElement: () => ({ style: {} }),
    body: { append: () => {} },
  };
  globalThis.window = { innerHeight: 800, scrollBy: () => {} };
  globalThis.location = { pathname: "/i/bookmarks" };
  const removed = [];
  globalThis.chrome = {
    runtime: {
      getURL: (file) => pathToFileURL(join(root, file)).href,
      sendMessage: (message, callback) => {
        sent.push(message);
        callback?.({ saved: 0, skipped: 0 });
      },
    },
    storage: { local: { get: async (key) => ({ [key]: Date.now() }), remove: async (key) => removed.push(key) } },
  };
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => realSetTimeout(fn, 0);
  try {
    await import("../x-loader.js");
    await Bun.sleep(150);
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
  expect(removed.sort()).toEqual(["importX", "syncX"]);
  expect(sent.map((m) => m.type)).toContain("x-sync-done");
  expect(sent.find((m) => m.type === "x-import").items).toEqual([{ url: "https://x.com/u/status/9", title: "", source: "x" }]);
  expect(listeners).toHaveLength(1);
  const [type, handler, capture] = listeners[0];
  expect([type, capture]).toEqual(["click", true]);
  const article = {
    querySelectorAll: () => [{ getAttribute: () => "/u/status/5" }],
    querySelector: () => ({ textContent: "hello" }),
  };
  handler({ isTrusted: true, target: { closest: () => ({ closest: () => article }) } });
  expect(sent.at(-1)).toEqual({ type: "x-bookmark", hrefs: ["/u/status/5"], text: "hello" });
});

test("options-page.js fills the form from storage", async () => {
  const fields = { apiUrl: { value: "" }, token: { value: "" }, status: {}, importStatus: {}, importChrome: { addEventListener: () => {} }, importX: { addEventListener: () => {} } };
  globalThis.document = {
    getElementById: (id) => fields[id],
    querySelector: () => ({ addEventListener: () => {} }),
  };
  globalThis.chrome = {
    bookmarks: { getTree: async () => [] },
    storage: { local: { get: async (defaults) => ({ ...defaults, token: "saved" }), set: async () => {} } },
  };
  await import("../options-page.js");
  await Bun.sleep(10);
  expect(fields.apiUrl.value).toBe("https://api.devendram.com");
  expect(fields.token.value).toBe("saved");
});

test("options.html has the fields the script needs and loads the page script", () => {
  const html = read("options.html");
  for (const id of ["apiUrl", "token", "status", "importChrome", "importX", "importStatus"]) expect(html).toContain(`id="${id}"`);
  expect(html).toContain("<form>");
  expect(html).toContain('src="options-page.js"');
});

test("manifest.json points only to files that exist", () => {
  const manifest = JSON.parse(read("manifest.json"));
  const files = [
    manifest.background.service_worker,
    manifest.options_ui.page,
    ...manifest.content_scripts.flatMap((c) => c.js),
    ...manifest.web_accessible_resources.flatMap((r) => r.resources),
  ];
  for (const file of files) expect(existsSync(join(root, file))).toBe(true);
  expect(manifest.manifest_version).toBe(3);
  expect(manifest.host_permissions).toContain("https://api.devendram.com/*");
});
