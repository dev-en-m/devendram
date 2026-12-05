import { describe, expect, test } from "bun:test";
import { COLUMNS, extractUrls, matches, moveLocal, tagsToText, textToTags } from "../../lib/board.js";

const card = (id, col, title = `c${id}`) => ({ id, col, title, note: "", tags: [] });
const ids = (cards, col) => cards.filter((c) => c.col === col).map((c) => c.id);

describe("columns", () => {
  test("has four columns in order", () => {
    expect(COLUMNS.map((c) => c.id)).toEqual(["ideas", "todo", "doing", "done"]);
  });
});

describe("tags", () => {
  test("joins tags with a middle dot", () => {
    expect(tagsToText(["Site", "CSS"])).toBe("Site · CSS");
    expect(tagsToText([])).toBe("");
  });
  test("splits on a middle dot or a comma, and drops empty tags", () => {
    expect(textToTags("Site · CSS, Agents ,, ·")).toEqual(["Site", "CSS", "Agents"]);
    expect(textToTags("")).toEqual([]);
  });
});

describe("matches", () => {
  const c = { title: "Dark theme", note: "Muted text", tags: ["Site", "CSS"] };
  test("an empty query matches every card", () => {
    expect(matches(c, "")).toBe(true);
  });
  test("looks in the title, the note, and the tags, ignoring case", () => {
    expect(matches(c, "dark")).toBe(true);
    expect(matches(c, "MUTED")).toBe(true);
    expect(matches(c, "css")).toBe(true);
    expect(matches(c, "nope")).toBe(false);
  });
});

describe("moveLocal", () => {
  const base = [card(1, "todo"), card(2, "todo"), card(3, "todo"), card(4, "done")];
  test("moves a card inside a column", () => {
    expect(ids(moveLocal(base, 3, "todo", 0), "todo")).toEqual([3, 1, 2]);
    expect(ids(moveLocal(base, 1, "todo", 1), "todo")).toEqual([2, 1, 3]);
  });
  test("moves a card to the end when the index is past the end", () => {
    expect(ids(moveLocal(base, 1, "todo", 99), "todo")).toEqual([2, 3, 1]);
  });
  test("moves a card to another column", () => {
    const next = moveLocal(base, 1, "done", 0);
    expect(ids(next, "done")).toEqual([1, 4]);
    expect(ids(next, "todo")).toEqual([2, 3]);
    expect(next.find((c) => c.id === 1).col).toBe("done");
    expect(ids(moveLocal(base, 1, "ideas", 0), "ideas")).toEqual([1]);
  });
  test("does not change the original list", () => {
    moveLocal(base, 1, "done", 0);
    expect(base[0].col).toBe("todo");
  });
});

describe("extractUrls", () => {
  test("returns links from a note without trailing punctuation", () => {
    expect(extractUrls("See https://a.com/x, and (http://b.org/y).")).toEqual(["https://a.com/x", "http://b.org/y"]);
  });
  test("removes duplicates", () => {
    expect(extractUrls("https://a.com https://a.com")).toEqual(["https://a.com"]);
  });
  test("returns an empty list when there is no link", () => {
    expect(extractUrls("no link")).toEqual([]);
  });
});
