import { defaults } from "./lib.js";
import { chromeItems, importItems } from "./import.js";

export async function initOptions({ doc, storage, bookmarks, tabs, fetch }) {
  const apiUrl = doc.getElementById("apiUrl");
  const token = doc.getElementById("token");
  const status = doc.getElementById("status");
  const importStatus = doc.getElementById("importStatus");
  const saved = await storage.get(defaults);
  apiUrl.value = saved.apiUrl;
  token.value = saved.token;

  doc.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    await storage.set({ apiUrl: apiUrl.value, token: token.value });
    status.textContent = "Saved";
  });

  doc.getElementById("importChrome").addEventListener("click", async () => {
    importStatus.textContent = "Importing...";
    try {
      const { items, skipped } = chromeItems(await bookmarks.getTree());
      const totals = await importItems({ items, fetch, getConfig: () => storage.get(defaults) });
      importStatus.textContent = `Imported ${totals.saved}, skipped ${totals.skipped + skipped}`;
    } catch (error) {
      importStatus.textContent = `Import failed: ${error.message}`;
    }
  });

  doc.getElementById("importX").addEventListener("click", async () => {
    await storage.set({ importX: Date.now() });
    await tabs.create({ url: "https://x.com/i/bookmarks" });
    importStatus.textContent = "X opened. Keep that tab open until it shows Done.";
  });
}
