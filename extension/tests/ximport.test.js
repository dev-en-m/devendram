import { describe, expect, test } from "bun:test";
import { collectVisible, maybeImport, runImport, statusBox } from "../x-import.js";

const article = ({ href, text, bookmarked = true, time }) => ({
  querySelector: (sel) => {
    if (sel === "time[datetime]") return time ? { getAttribute: () => time } : null;
    if (sel === '[data-testid="removeBookmark"]') return bookmarked ? {} : null;
    if (sel === '[data-testid="tweetText"]') return text === undefined ? null : { textContent: text };
    return null;
  },
  querySelectorAll: () => (href ? [{ getAttribute: () => href }, { getAttribute: () => `${href}/analytics` }] : []),
});

describe("collectVisible", () => {
  test("keeps bookmarked tweets with a tweet link", () => {
    const doc = {
      querySelectorAll: () => [
        article({ href: "/a/status/1", text: "one", time: "2023-04-05T06:07:08.000Z" }),
        article({ href: "/b/status/2" }),
        article({ href: "/c/status/3", text: "ad", bookmarked: false }),
        article({}),
      ],
    };
    expect(collectVisible(doc).map((item) => "created_at" in item)).toEqual([true, false]);
    expect(collectVisible(doc)).toEqual([
      { url: "https://x.com/a/status/1", title: "one", source: "x", created_at: "2023-04-05T06:07:08.000Z" },
      { url: "https://x.com/b/status/2", title: "", source: "x" },
    ]);
  });
});

function scripted(pages) {
  let step = 0;
  return {
    doc: { querySelectorAll: () => pages[Math.min(step, pages.length - 1)] },
    win: { innerHeight: 1000, scrollBy: () => (step += 1) },
  };
}
const tweets = (from, to) => Array.from({ length: to - from }, (_, i) => article({ href: `/u/status/${from + i}`, text: "t" }));

describe("runImport", () => {
  test("collects while scrolling, sends batches of 100, and stops after 5 quiet steps", async () => {
    const { doc, win } = scripted([tweets(0, 60), tweets(60, 120), tweets(120, 150)]);
    const sent = [];
    const send = async (items) => (sent.push(items.length), { saved: items.length, skipped: 0 });
    const statuses = [];
    const totals = await runImport({ doc, win, send, sleep: async () => {}, setStatus: (t) => statuses.push(t) });
    expect(sent).toEqual([100, 50]);
    expect(totals).toEqual({ saved: 150, skipped: 0 });
    expect(statuses.at(-1)).toBe("Done. Imported 150, skipped 0.");
    expect(statuses).toContain("Found 120...");
  });

  test("does not count the same tweet twice", async () => {
    const { doc, win } = scripted([tweets(0, 5), tweets(3, 8)]);
    const sent = [];
    const send = async (items) => (sent.push(...items), { saved: items.length, skipped: 0 });
    await runImport({ doc, win, send, sleep: async () => {}, setStatus: () => {} });
    expect(sent).toHaveLength(8);
  });

  test("an empty page sends nothing", async () => {
    const { doc, win } = scripted([[]]);
    let calls = 0;
    const totals = await runImport({ doc, win, send: async () => calls++, sleep: async () => {}, setStatus: () => {} });
    expect(calls).toBe(0);
    expect(totals).toEqual({ saved: 0, skipped: 0 });
  });

  test("treats an error answer from the background as a failure", async () => {
    const { doc, win } = scripted([tweets(0, 3)]);
    const statuses = [];
    await runImport({ doc, win, send: async () => ({ error: "Set the token first" }), sleep: async () => {}, setStatus: (t) => statuses.push(t) });
    expect(statuses.at(-1)).toBe("Import failed: Set the token first. Imported 0 before the error.");
  });

  test("with stopWhenKnown it stops after a batch with no new link", async () => {
    const { doc, win } = scripted([tweets(0, 30), tweets(30, 60), tweets(60, 90), tweets(90, 120)]);
    const sent = [];
    const answers = [{ saved: 20, skipped: 0, added: 5 }, { saved: 20, skipped: 0, added: 0 }];
    const send = async (items) => (sent.push(items.length), answers.shift());
    const statuses = [];
    const totals = await runImport({ doc, win, send, sleep: async () => {}, setStatus: (t) => statuses.push(t), batch: 20, stopWhenKnown: true });
    expect(sent).toEqual([20, 20]);
    expect(totals).toEqual({ saved: 40, skipped: 0 });
    expect(statuses.at(-1)).toBe("Done. Imported 40, skipped 0.");
  });

  test("with stopWhenKnown it still sends the last partial batch when the page ends", async () => {
    const { doc, win } = scripted([tweets(0, 25)]);
    const sent = [];
    const send = async (items) => (sent.push(items.length), { saved: items.length, skipped: 0 });
    await runImport({ doc, win, send, sleep: async () => {}, setStatus: () => {}, batch: 20, stopWhenKnown: true });
    expect(sent).toEqual([20, 5]);
  });

  test("without stopWhenKnown a batch with no new link does not stop the import", async () => {
    const { doc, win } = scripted([tweets(0, 60)]);
    const sent = [];
    const send = async (items) => (sent.push(items.length), { saved: items.length, skipped: 0, added: 0 });
    await runImport({ doc, win, send, sleep: async () => {}, setStatus: () => {}, batch: 20 });
    expect(sent).toEqual([20, 20, 20]);
  });

  test("reports an error from the background and keeps what was saved", async () => {
    const { doc, win } = scripted([tweets(0, 100), tweets(100, 110)]);
    const statuses = [];
    let n = 0;
    const send = async (items) => {
      n += 1;
      if (n === 2) throw new Error("Server answered 500");
      return { saved: items.length, skipped: 0 };
    };
    const totals = await runImport({ doc, win, send, sleep: async () => {}, setStatus: (t) => statuses.push(t) });
    expect(totals).toEqual({ saved: 100, skipped: 0 });
    expect(statuses.at(-1)).toBe("Import failed: Server answered 500. Imported 100 before the error.");
  });
});

describe("maybeImport", () => {
  const make = ({ stored, path = "/i/bookmarks", now = 1000, key = "importX" }) => {
    const removed = [];
    let ran = 0;
    return {
      removed,
      ran: () => ran,
      args: {
        storage: { get: async (k) => ({ [k]: stored }), remove: async (k) => removed.push(k) },
        key,
        location: { pathname: path },
        now: () => now,
        run: async () => (ran += 1),
      },
    };
  };
  test("runs once when the flag is fresh and the page is the bookmarks page", async () => {
    const t = make({ stored: 900 });
    await maybeImport(t.args);
    expect(t.ran()).toBe(1);
    expect(t.removed).toEqual(["importX"]);
  });
  test("does nothing without a flag", async () => {
    const t = make({ stored: undefined });
    await maybeImport(t.args);
    expect(t.ran()).toBe(0);
    expect(t.removed).toEqual([]);
  });
  test("drops an old flag without running", async () => {
    const t = make({ stored: 1, now: 1000 + 3 * 60 * 1000 });
    await maybeImport(t.args);
    expect(t.ran()).toBe(0);
    expect(t.removed).toEqual(["importX"]);
  });
  test("also runs on the history page, where X redirects the bookmarks page", async () => {
    const t = make({ stored: 900, path: "/i/history" });
    await maybeImport(t.args);
    expect(t.ran()).toBe(1);
    expect(t.removed).toEqual(["importX"]);
  });
  test("reads and clears the flag that the key names", async () => {
    const t = make({ stored: 900, key: "syncX" });
    await maybeImport(t.args);
    expect(t.ran()).toBe(1);
    expect(t.removed).toEqual(["syncX"]);
  });
  test("keeps the flag on other pages", async () => {
    const t = make({ stored: 900, path: "/home" });
    await maybeImport(t.args);
    expect(t.ran()).toBe(0);
    expect(t.removed).toEqual([]);
  });
});

describe("statusBox", () => {
  test("adds one box to the page and updates its text", () => {
    const appended = [];
    const box = { style: {}, textContent: "" };
    const doc = { createElement: () => box, body: { append: (el) => appended.push(el) } };
    const set = statusBox(doc);
    set("Found 3...");
    set("Done.");
    expect(appended).toEqual([box]);
    expect(box.textContent).toBe("Done.");
  });
});
