const load = (file) => import(chrome.runtime.getURL(file));

Promise.all([load("x.js"), load("x-import.js")]).then(([{ handleClick }, { maybeImport, runImport, statusBox }]) => {
  document.addEventListener("click", (event) => handleClick(event, (message) => chrome.runtime.sendMessage(message)), true);
  maybeImport({
    storage: chrome.storage.local,
    location,
    now: Date.now,
    run: () =>
      runImport({
        doc: document,
        win: window,
        send: (items) => new Promise((resolve) => chrome.runtime.sendMessage({ type: "x-import", items }, resolve)),
        sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        setStatus: statusBox(document),
      }),
  });
});
