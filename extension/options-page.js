import { initOptions } from "./options.js";

initOptions({ doc: document, storage: chrome.storage.local, bookmarks: chrome.bookmarks, tabs: chrome.tabs, fetch });
