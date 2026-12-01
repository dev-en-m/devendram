import { importItems } from "./import.js";

export function statusUrl(hrefs) {
  const href = hrefs.find((value) => /^\/[^/]+\/status\/\d+/.test(value));
  return href ? `https://x.com${href.match(/^\/[^/]+\/status\/\d+/)[0]}` : null;
}

export function createSaver({ fetch, storage, getConfig }) {
  async function send(item) {
    const { apiUrl, token } = await getConfig();
    if (!token) return false;
    try {
      const res = await fetch(new URL("/api/bookmarks", apiUrl).toString(), {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify(item),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function pending() {
    return (await storage.get("pending")).pending ?? [];
  }

  return {
    async save(item) {
      if (!(await send(item))) await storage.set({ pending: [...(await pending()), item] });
    },
    async flush() {
      const kept = [];
      for (const item of await pending()) if (!(await send(item))) kept.push(item);
      await storage.set({ pending: kept });
    },
  };
}

export const defaults = { apiUrl: "https://api.devendram.com", token: "" };

export function createExtension(chrome, fetch) {
  const saver = createSaver({
    fetch,
    storage: chrome.storage.local,
    getConfig: () => chrome.storage.local.get(defaults),
  });
  chrome.bookmarks.onCreated.addListener((_id, node) => {
    if (node.url) return saver.save({ url: node.url, title: node.title, source: "chrome" });
  });
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "x-import") {
      importItems({ items: message.items, fetch, getConfig: () => chrome.storage.local.get(defaults) }).then(
        sendResponse,
        (error) => sendResponse({ error: error.message })
      );
      return true;
    }
    if (message.type !== "x-bookmark") return;
    const url = statusUrl(message.hrefs);
    if (url) return saver.save({ url, title: message.text, source: "x" });
  });
  chrome.runtime.onStartup.addListener(saver.flush);
  chrome.runtime.onInstalled.addListener(saver.flush);
  chrome.alarms.create("flush", { periodInMinutes: 15 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === "flush") return saver.flush();
  });
}
