import { statusUrl } from "./lib.js";

const BATCH = 100;
const QUIET_LIMIT = 5;
const MAX_STEPS = 3000;
const PAGES = ["/i/bookmarks", "/i/history"];
const FLAG_MAX_AGE = 2 * 60 * 1000;

export function collectVisible(doc) {
  return [...doc.querySelectorAll("article")].flatMap((article) => {
    if (!article.querySelector('[data-testid="removeBookmark"]')) return [];
    const hrefs = [...article.querySelectorAll('a[href*="/status/"]')].map((a) => a.getAttribute("href"));
    const url = statusUrl(hrefs);
    if (!url) return [];
    const created_at = article.querySelector("time[datetime]")?.getAttribute("datetime");
    const title = article.querySelector('[data-testid="tweetText"]')?.textContent ?? "";
    return [{ url, title, source: "x", ...(created_at && { created_at }) }];
  });
}

export async function runImport({ doc, win, send, sleep, setStatus, batch = BATCH, stopWhenKnown = false }) {
  const seen = new Set();
  const pending = [];
  const totals = { saved: 0, skipped: 0 };
  const flush = async (items) => {
    const answer = await send(items);
    if (answer.error) throw new Error(answer.error);
    totals.saved += answer.saved;
    totals.skipped += answer.skipped;
    return answer;
  };
  try {
    let quiet = 0;
    let caughtUp = false;
    for (let step = 0; step < MAX_STEPS && quiet < QUIET_LIMIT && !caughtUp; step += 1) {
      const before = seen.size;
      for (const item of collectVisible(doc)) {
        if (!seen.has(item.url)) {
          seen.add(item.url);
          pending.push(item);
        }
      }
      quiet = seen.size > before ? 0 : quiet + 1;
      setStatus(`Found ${seen.size}...`);
      while (pending.length >= batch && !caughtUp) {
        const answer = await flush(pending.splice(0, batch));
        caughtUp = stopWhenKnown && answer.added === 0;
      }
      win.scrollBy(0, win.innerHeight * 0.9);
      await sleep(1200);
    }
    if (pending.length > 0 && !caughtUp) await flush(pending.splice(0));
    setStatus(`Done. Imported ${totals.saved}, skipped ${totals.skipped}.`);
  } catch (error) {
    setStatus(`Import failed: ${error.message}. Imported ${totals.saved} before the error.`);
  }
  return totals;
}

export async function maybeImport({ storage, location, now, run, key = "importX" }) {
  const stamp = (await storage.get(key))[key];
  if (stamp === undefined || !PAGES.includes(location.pathname)) return;
  await storage.remove(key);
  if (now() - stamp <= FLAG_MAX_AGE) await run();
}

export function statusBox(doc) {
  const box = doc.createElement("div");
  Object.assign(box.style, {
    position: "fixed",
    top: "16px",
    right: "16px",
    zIndex: "2147483647",
    padding: "10px 14px",
    borderRadius: "8px",
    background: "#111",
    color: "#fff",
    font: "14px system-ui, sans-serif",
  });
  doc.body.append(box);
  return (text) => {
    box.textContent = text;
  };
}
