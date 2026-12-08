import { describe, expect, test } from "bun:test";
import { chromeItems, importItems } from "../import.js";

const tree = [
  {
    title: "",
    children: [
      {
        title: "Bar",
        children: [
          { title: "A", url: "https://a.com/", dateAdded: 1600000000000 },
          { title: "Deep", children: [{ title: "B", url: "http://b.com/x", dateAdded: 1500000000000 }] },
        ],
      },
      { title: "Script", url: "javascript:alert(1)", dateAdded: 1 },
      { title: "Chrome page", url: "chrome://settings", dateAdded: 2 },
    ],
  },
];

describe("chromeItems", () => {
  test("walks folders, keeps http links with their dates, and counts the rest", () => {
    expect(chromeItems(tree)).toEqual({
      items: [
        { url: "https://a.com/", title: "A", source: "chrome", created_at: 1600000000000 },
        { url: "http://b.com/x", title: "B", source: "chrome", created_at: 1500000000000 },
      ],
      skipped: 2,
    });
  });
  test("an empty tree gives nothing", () => {
    expect(chromeItems([])).toEqual({ items: [], skipped: 0 });
  });
});

function setup({ config = { apiUrl: "https://site.test/", token: "tok" }, replies = [] } = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), headers: init.headers });
    const reply = replies.shift() ?? { saved: JSON.parse(init.body).items.length, skipped: 0 };
    return reply.status
      ? { ok: false, status: reply.status }
      : { ok: true, status: 200, json: async () => reply };
  };
  return { calls, run: (items) => importItems({ items, fetch, getConfig: async () => config }) };
}

describe("importItems", () => {
  test("sends batches of 200 and adds up the answers", async () => {
    const { calls, run } = setup({ replies: [{ saved: 199, skipped: 1, added: 4 }, { saved: 50, skipped: 0, added: 2 }] });
    const items = Array.from({ length: 250 }, (_, i) => ({ url: `https://a.com/${i}` }));
    expect(await run(items)).toEqual({ saved: 249, skipped: 1, added: 6 });
    expect(calls.map((c) => c.body.items.length)).toEqual([200, 50]);
    expect(calls[0].url).toBe("https://site.test/api/bookmarks/import");
    expect(calls[0].headers.authorization).toBe("Bearer tok");
  });
  test("an empty list sends nothing", async () => {
    const { calls, run } = setup();
    expect(await run([])).toEqual({ saved: 0, skipped: 0, added: 0 });
    expect(calls).toHaveLength(0);
  });
  test("fails with a clear message when the token is missing or the server refuses", async () => {
    await expect(setup({ config: { apiUrl: "https://site.test" } }).run([{ url: "https://a.com" }])).rejects.toThrow(
      "Set the token first"
    );
    await expect(setup({ replies: [{ status: 401 }] }).run([{ url: "https://a.com" }])).rejects.toThrow(
      "Server answered 401"
    );
  });
});
