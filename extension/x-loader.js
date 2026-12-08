const load = (file) => import(chrome.runtime.getURL(file));

Promise.all([load("x.js"), load("x-import.js")]).then(([{ handleClick }, { maybeImport, runImport, statusBox }]) => {
  document.addEventListener("click", (event) => handleClick(event, (message) => chrome.runtime.sendMessage(message)), true);
  const importArgs = () => ({
    doc: document,
    win: window,
    send: (items) => new Promise((resolve) => chrome.runtime.sendMessage({ type: "x-import", items }, resolve)),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    setStatus: statusBox(document),
  });
  const base = { storage: chrome.storage.local, location, now: Date.now };
  maybeImport({ ...base, run: () => runImport(importArgs()) });
  maybeImport({
    ...base,
    key: "syncX",
    run: async () => {
      await runImport({ ...importArgs(), batch: 20, stopWhenKnown: true });
      chrome.runtime.sendMessage({ type: "x-sync-done" });
    },
  });
});
