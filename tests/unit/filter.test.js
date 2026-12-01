import { describe, expect, test } from "bun:test";
import { FILTERS, bySource } from "../../app/gems/filter.js";

const rows = [
  { id: 1, source: "chrome" },
  { id: 2, source: "x" },
  { id: 3, source: "chrome" },
];

describe("bySource", () => {
  test("all returns every row", () => {
    expect(bySource(rows, "all")).toEqual(rows);
  });
  test("chrome and x return only their rows", () => {
    expect(bySource(rows, "chrome").map((r) => r.id)).toEqual([1, 3]);
    expect(bySource(rows, "x").map((r) => r.id)).toEqual([2]);
  });
  test("lists the filters in order with labels", () => {
    expect(FILTERS).toEqual([
      { value: "all", label: "All" },
      { value: "chrome", label: "Chrome" },
      { value: "x", label: "X" },
    ]);
  });
});
