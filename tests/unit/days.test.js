import { describe, expect, test } from "bun:test";
import { dayLabel, groupByDay, todayOnly } from "../../app/gems/days.js";

test("groups items by India date and keeps the order", () => {
  const rows = [
    { id: 3, created_at: new Date("2026-12-01T20:00:00Z") },
    { id: 2, created_at: new Date("2026-12-01T10:00:00Z") },
    { id: 1, created_at: new Date("2026-11-30T10:00:00Z") },
  ];
  const groups = groupByDay(rows);
  expect(groups.map(([day, items]) => [day, items.map((r) => r.id)])).toEqual([
    ["2026-12-02", [3]],
    ["2026-12-01", [2]],
    ["2026-11-30", [1]],
  ]);
});

test("puts two items from one day in one group", () => {
  const rows = [
    { id: 2, created_at: new Date("2026-12-01T10:00:00Z") },
    { id: 1, created_at: new Date("2026-12-01T05:00:00Z") },
  ];
  expect(groupByDay(rows)).toHaveLength(1);
});

test("formats a day label", () => {
  expect(dayLabel("2026-12-01")).toBe("December 1, 2026");
});

test("an empty list gives no groups", () => {
  expect(groupByDay([])).toEqual([]);
});

test("accepts dates as ISO strings, as the API sends them", () => {
  const groups = groupByDay([{ id: 1, created_at: "2026-12-01T10:00:00.000Z" }]);
  expect(groups.map(([day]) => day)).toEqual(["2026-12-01"]);
});


describe("todayOnly", () => {
  const now = new Date("2026-12-01T20:00:00Z");
  const row = (id, at) => ({ id, created_at: at });

  test("keeps only the rows from the same India day as now", () => {
    const rows = [
      row(1, "2026-12-01T19:00:00Z"),
      row(2, "2026-12-01T18:29:00Z"),
      row(3, "2026-12-02T10:00:00Z"),
      row(4, "2026-11-30T10:00:00Z"),
    ];
    expect(todayOnly(rows, now).map((r) => r.id)).toEqual([1, 3]);
  });

  test("uses the current time by default", () => {
    const rows = [row(1, new Date().toISOString()), row(2, "2020-01-01T00:00:00Z")];
    expect(todayOnly(rows).map((r) => r.id)).toEqual([1]);
  });
});
