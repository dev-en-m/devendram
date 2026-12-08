import { describe, expect, test } from "bun:test";
import { createSaver, statusUrl } from "../lib.js";

describe("statusUrl", () => {
  test("picks the first tweet link and ignores the rest", () => {
    expect(statusUrl(["/someone", "/someone/status/123/photo/1", "/other/status/456"])).toBe(
      "https://x.com/someone/status/123"
    );
  });
  test("accepts a plain status link and the analytics link", () => {
    expect(statusUrl(["/a/status/1"])).toBe("https://x.com/a/status/1");
    expect(statusUrl(["/a/status/1/analytics"])).toBe("https://x.com/a/status/1");
  });
  test("returns null when there is no tweet link", () => {
    expect(statusUrl(["/home", "/explore"])).toBeNull();
    expect(statusUrl([])).toBeNull();
  });
});

function setup({ config = { apiUrl: "https://site.test/", token: "tok" }, responses = [] } = {}) {
  const store = { pending: [] };
  const calls = [];
  const storage = {
    get: async (key) => ({ [key]: store[key] }),
    set: async (values) => Object.assign(store, values),
  };
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const next = responses.shift() ?? { ok: true };
    if (next instanceof Error) throw next;
    return next;
  };
  const saver = createSaver({ fetch, storage, getConfig: async () => config });
  return { saver, store, calls };
}

describe("createSaver", () => {
  test("posts the bookmark with the bearer token", async () => {
    const { saver, calls, store } = setup();
    await saver.save({ url: "https://a.com", title: "A", source: "chrome" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://site.test/api/bookmarks");
    expect(calls[0].init.headers.authorization).toBe("Bearer tok");
    expect(JSON.parse(calls[0].init.body)).toEqual({ url: "https://a.com", title: "A", source: "chrome" });
    expect(store.pending).toEqual([]);
  });

  test("queues the bookmark when the server answers with an error", async () => {
    const { saver, store } = setup({ responses: [{ ok: false }] });
    await saver.save({ url: "https://a.com", title: "A", source: "chrome" });
    expect(store.pending).toHaveLength(1);
  });

  test("queues the bookmark when the network fails", async () => {
    const { saver, store } = setup({ responses: [new Error("offline")] });
    await saver.save({ url: "https://a.com", title: "A", source: "x" });
    expect(store.pending).toEqual([{ url: "https://a.com", title: "A", source: "x" }]);
  });

  test("queues the bookmark when no token is set", async () => {
    const { saver, store, calls } = setup({ config: {} });
    await saver.save({ url: "https://a.com", title: "A", source: "chrome" });
    expect(calls).toHaveLength(0);
    expect(store.pending).toHaveLength(1);
  });

  test("flush sends the queue and keeps only the failures", async () => {
    const { saver, store } = setup({ responses: [{ ok: false }, { ok: true }, { ok: false }] });
    store.pending = [
      { url: "https://a.com", title: "", source: "chrome" },
      { url: "https://b.com", title: "", source: "chrome" },
    ];
    await saver.flush();
    expect(store.pending.map((p) => p.url)).toEqual(["https://a.com"]);
  });

  test("flush with an empty or missing queue does nothing", async () => {
    const { saver, calls, store } = setup();
    store.pending = undefined;
    await saver.flush();
    expect(calls).toHaveLength(0);
  });
});

import { createExtension } from "../lib.js";
import { handleClick } from "../x.js";
import { initOptions } from "../options.js";

function fakeChrome({ local = {} } = {}) {
  const listeners = {};
  const on = (name) => ({ addListener: (fn) => (listeners[name] = fn) });
  const alarms = [];
  const tabs = { created: [], removed: [] };
  const chrome = {
    tabs: {
      create: async (info) => (tabs.created.push(info), { id: 77 }),
      remove: async (id) => {
        tabs.removed.push(id);
        if (tabs.fail) throw new Error("No tab");
      },
    },
    bookmarks: { onCreated: on("created") },
    runtime: { onMessage: on("message"), onStartup: on("startup"), onInstalled: on("installed") },
    alarms: { create: (...args) => alarms.push(args), onAlarm: on("alarm") },
    storage: {
      local: {
        get: async (key) =>
          typeof key === "string" ? { [key]: local[key] } : { ...key, ...local },
        set: async (values) => Object.assign(local, values),
      },
    },
  };
  return { chrome, listeners, alarms, local, tabs };
}

describe("createExtension", () => {
  function build(local = { token: "tok", apiUrl: "https://site.test" }) {
    const sent = [];
    const urls = [];
    const fake = fakeChrome({ local });
    const fetch = async (url, init) => (
      urls.push(url), sent.push(JSON.parse(init.body)), { ok: true, status: 200, json: async () => ({ saved: 1, skipped: 0, added: 1 }) }
    );
    createExtension(fake.chrome, fetch);
    return { ...fake, sent, urls };
  }

  test("saves a Chrome bookmark and ignores folders", async () => {
    const { listeners, sent } = build();
    await listeners.created("1", { url: "https://a.com", title: "A" });
    await listeners.created("2", { title: "Folder" });
    expect(sent).toEqual([{ url: "https://a.com", title: "A", source: "chrome" }]);
  });

  test("saves a tweet from an x.com message and ignores other messages", async () => {
    const { listeners, sent } = build();
    await listeners.message({ type: "x-bookmark", hrefs: ["/u/status/9"], text: "hello" });
    await listeners.message({ type: "x-bookmark", hrefs: ["/home"] });
    await listeners.message({ type: "other" });
    expect(sent).toEqual([{ url: "https://x.com/u/status/9", title: "hello", source: "x" }]);
  });

  test("imports a batch of X bookmarks and answers the totals", async () => {
    const { listeners, sent } = build();
    const replies = [];
    const keep = await listeners.message(
      { type: "x-import", items: [{ url: "https://x.com/u/status/1", title: "", source: "x" }] },
      {},
      (reply) => replies.push(reply)
    );
    await Bun.sleep(10);
    expect(keep).toBe(true);
    expect(sent[0].items).toHaveLength(1);
    expect(replies).toEqual([{ saved: 1, skipped: 0, added: 1 }]);
  });

  test("answers an error when the X import fails", async () => {
    const { listeners } = build({ apiUrl: "https://site.test" });
    const replies = [];
    await listeners.message({ type: "x-import", items: [{ url: "https://x.com/u/status/1" }] }, {}, (r) => replies.push(r));
    await Bun.sleep(10);
    expect(replies).toEqual([{ error: "Set the token first" }]);
  });

  test("uses the default api url and flushes on startup, install, and alarm", async () => {
    const { listeners, alarms, local, sent, urls } = build({ token: "tok", lastSyncX: Date.now() });
    local.pending = [{ url: "https://q.com", title: "", source: "chrome" }];
    await listeners.startup();
    expect(sent).toHaveLength(1);
    expect(urls[0]).toBe("https://api.devendram.com/api/bookmarks");
    local.pending = [{ url: "https://r.com", title: "", source: "chrome" }];
    await listeners.installed();
    await listeners.alarm({ name: "flush" });
    await listeners.alarm({ name: "other" });
    expect(sent).toHaveLength(2);
    expect(alarms).toEqual([["flush", { periodInMinutes: 15 }]]);
  });
});

describe("X sync on startup", () => {
  const HOUR = 60 * 60 * 1000;
  function build(local) {
    const fake = fakeChrome({ local });
    createExtension(fake.chrome, async () => ({ ok: true, json: async () => ({}) }));
    return fake;
  }

  test("opens the X bookmarks page in a background tab and records the sync", async () => {
    const { listeners, tabs, local, alarms } = build({ token: "tok" });
    const before = Date.now();
    await listeners.startup();
    expect(tabs.created).toEqual([{ url: "https://x.com/i/bookmarks", active: false }]);
    expect(local.syncX).toBeGreaterThanOrEqual(before);
    expect(local.lastSyncX).toBe(local.syncX);
    expect(local.syncTab).toBe(77);
    expect(alarms).toContainEqual(["closeSync", { delayInMinutes: 10 }]);
  });

  test("does not sync again within 6 hours", async () => {
    const { listeners, tabs } = build({ token: "tok", lastSyncX: Date.now() - 5 * HOUR });
    await listeners.startup();
    expect(tabs.created).toEqual([]);
  });

  test("syncs again after 6 hours", async () => {
    const { listeners, tabs } = build({ token: "tok", lastSyncX: Date.now() - 7 * HOUR });
    await listeners.startup();
    expect(tabs.created).toHaveLength(1);
  });

  test("does not sync without a token", async () => {
    const { listeners, tabs } = build({});
    await listeners.startup();
    expect(tabs.created).toEqual([]);
  });

  test("closes the sync tab when the page says it is done, and forgets the tab", async () => {
    const { listeners, tabs, local } = build({ token: "tok", syncTab: 77 });
    listeners.message({ type: "x-sync-done" }, { tab: { id: 77 } });
    await Bun.sleep(10);
    expect(tabs.removed).toEqual([77]);
    expect(local.syncTab).toBeNull();
  });

  test("the close alarm removes a tab that is still open", async () => {
    const { listeners, tabs, local } = build({ token: "tok", syncTab: 77 });
    await listeners.alarm({ name: "closeSync" });
    expect(tabs.removed).toEqual([77]);
    expect(local.syncTab).toBeNull();
  });

  test("the close alarm does nothing when the tab is already gone", async () => {
    const { listeners, tabs } = build({ token: "tok", syncTab: null });
    await listeners.alarm({ name: "closeSync" });
    expect(tabs.removed).toEqual([]);
  });

  test("the close alarm ignores a tab that the user closed", async () => {
    const { listeners, tabs } = build({ token: "tok", syncTab: 77 });
    tabs.fail = true;
    await listeners.alarm({ name: "closeSync" });
    expect(tabs.removed).toEqual([77]);
  });
});

describe("handleClick", () => {
  const article = (hrefs, text) => ({
    querySelectorAll: () => hrefs.map((h) => ({ getAttribute: () => h })),
    querySelector: () => (text === undefined ? null : { textContent: text }),
  });
  const event = (button, isTrusted = true) => ({ isTrusted, target: { closest: (sel) => (sel === '[data-testid="bookmark"]' ? button : null) } });

  test("sends the tweet when the bookmark button is clicked", () => {
    const sent = [];
    const button = { closest: () => article(["/u/status/1"], "hi") };
    handleClick(event(button), (m) => sent.push(m));
    expect(sent).toEqual([{ type: "x-bookmark", hrefs: ["/u/status/1"], text: "hi" }]);
  });

  test("sends an empty text when the tweet has none", () => {
    const sent = [];
    handleClick(event({ closest: () => article(["/u/status/1"]) }), (m) => sent.push(m));
    expect(sent[0].text).toBe("");
  });

  test("ignores a click that a page script created", () => {
    const sent = [];
    const button = { closest: () => article(["/u/status/1"], "hi") };
    handleClick(event(button, false), (m) => sent.push(m));
    expect(sent).toEqual([]);
  });

  test("ignores other clicks and buttons outside a tweet", () => {
    const sent = [];
    handleClick(event(null), (m) => sent.push(m));
    handleClick(event({ closest: () => null }), (m) => sent.push(m));
    expect(sent).toEqual([]);
  });
});

describe("initOptions", () => {
  function build({ tree = [], replies = [] } = {}) {
    const local = { apiUrl: "https://old.test", token: "t" };
    const nodes = Object.fromEntries(
      ["apiUrl", "token", "status", "importStatus"].map((id) => [id, { value: "", textContent: "" }])
    );
    const handlers = {};
    nodes.importChrome = { addEventListener: (_, fn) => (handlers.importChrome = fn) };
    nodes.importX = { addEventListener: (_, fn) => (handlers.importX = fn) };
    const doc = {
      getElementById: (id) => nodes[id],
      querySelector: () => ({ addEventListener: (_, fn) => (handlers.submit = fn) }),
    };
    const storage = {
      get: async (defaults) => ({ ...defaults, ...local }),
      set: async (values) => Object.assign(local, values),
    };
    const bodies = [];
    const fetch = async (_url, init) => {
      bodies.push(JSON.parse(init.body));
      const reply = replies.shift() ?? { saved: 1, skipped: 0 };
      return reply.status ? { ok: false, status: reply.status } : { ok: true, json: async () => reply };
    };
    const bookmarks = { getTree: async () => tree };
    const opened = [];
    const tabs = { create: async (info) => opened.push(info.url) };
    return { doc, storage, fetch, bookmarks, tabs, nodes, handlers, local, bodies, opened };
  }

  test("fills the form and saves the values", async () => {
    const t = build();
    await initOptions(t);
    expect(t.nodes.apiUrl.value).toBe("https://old.test");
    t.nodes.token.value = "new";
    let prevented = false;
    await t.handlers.submit({ preventDefault: () => (prevented = true) });
    expect(prevented).toBe(true);
    expect(t.local.token).toBe("new");
    expect(t.nodes.status.textContent).toBe("Saved");
  });

  test("imports Chrome bookmarks and shows the counts", async () => {
    const tree = [{ children: [{ title: "A", url: "https://a.com", dateAdded: 5 }, { title: "S", url: "javascript:1" }] }];
    const t = build({ tree, replies: [{ saved: 1, skipped: 0 }] });
    await initOptions(t);
    await t.handlers.importChrome();
    expect(t.bodies[0].items).toEqual([{ url: "https://a.com", title: "A", source: "chrome", created_at: 5 }]);
    expect(t.nodes.importStatus.textContent).toBe("Imported 1, skipped 1");
  });

  test("the X import button sets a fresh flag and opens the bookmarks page", async () => {
    const t = build();
    await initOptions(t);
    await t.handlers.importX();
    expect(typeof t.local.importX).toBe("number");
    expect(t.opened).toEqual(["https://x.com/i/bookmarks"]);
    expect(t.nodes.importStatus.textContent).toBe("X opened. Keep that tab open until it shows Done.");
  });

  test("shows the error when the import fails", async () => {
    const tree = [{ children: [{ title: "A", url: "https://a.com", dateAdded: 5 }] }];
    const t = build({ tree, replies: [{ status: 401 }] });
    await initOptions(t);
    await t.handlers.importChrome();
    expect(t.nodes.importStatus.textContent).toBe("Import failed: Server answered 401");
  });
});
