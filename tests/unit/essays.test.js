import { describe, expect, test } from "bun:test";
import { describeError, monthYear, statusLabel } from "../../shared/essays.js";
import { safeNext } from "../../lib/next.js";

describe("monthYear", () => {
  test("shows the month and the year", () => {
    expect(monthYear("2026-12-01T10:00:00Z")).toBe("December 2026");
  });
  test("uses the India date near midnight", () => {
    expect(monthYear("2026-11-30T20:00:00Z")).toBe("December 2026");
  });
});

describe("statusLabel", () => {
  test("says Draft or the publish month", () => {
    expect(statusLabel({ published_at: null })).toBe("Draft");
    expect(statusLabel({ published_at: "2026-12-01T10:00:00Z" })).toBe("Published December 2026");
  });
});

describe("describeError", () => {
  test("gives a clear message for each known error", () => {
    expect(describeError(new Error("slug taken"))).toBe("That slug is taken.");
    expect(describeError(new Error("invalid"))).toBe("Check the title, the slug, and the text.");
    expect(describeError(new Error("empty"))).toBe("Write some text first.");
    expect(describeError(new Error("not found"))).toBe("That essay no longer exists.");
    expect(describeError(new Error("not found"), { "not found": "Gone." })).toBe("Gone.");
  });
  test("falls back to a general message", () => {
    expect(describeError(new Error("failed"))).toBe("Something went wrong. Try again.");
    expect(describeError(new TypeError("fetch failed"))).toBe("Something went wrong. Try again.");
  });
});

describe("safeNext", () => {
  test("allows only the write and gems pages", () => {
    expect(safeNext("?next=/write.html")).toBe("/write.html");
    expect(safeNext("?next=/gems.html")).toBe("/gems.html");
    expect(safeNext("?next=/upload.html")).toBe("/upload.html");
  });
  test("falls back to the gems page for anything else", () => {
    expect(safeNext("")).toBe("/gems.html");
    expect(safeNext("?next=https://evil.test")).toBe("/gems.html");
    expect(safeNext("?next=//evil.test")).toBe("/gems.html");
    expect(safeNext("?next=/other.html")).toBe("/gems.html");
  });
});
