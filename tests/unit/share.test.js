import { describe, expect, test } from "bun:test";
import { expiryLabel, shareUrl } from "../../shared/share.js";

describe("shareUrl", () => {
  test("joins the origin and the hash", () => {
    expect(shareUrl("https://devendram.com", "abc123abc123")).toBe("https://devendram.com/gems/abc123abc123");
  });
});

describe("expiryLabel", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  const at = (hours) => new Date(now.getTime() + hours * 3600000).toISOString();
  test("counts whole days, rounding up", () => {
    expect(expiryLabel(at(7 * 24), now)).toBe("Expires in 7 days");
    expect(expiryLabel(at(6 * 24 + 1), now)).toBe("Expires in 7 days");
    expect(expiryLabel(at(2 * 24), now)).toBe("Expires in 2 days");
  });
  test("uses the singular for one day", () => {
    expect(expiryLabel(at(24), now)).toBe("Expires in 1 day");
    expect(expiryLabel(at(5), now)).toBe("Expires in 1 day");
  });
  test("says the link is gone after the expiry time", () => {
    expect(expiryLabel(at(-1), now)).toBe("Expired");
  });
  test("uses the current time by default", () => {
    expect(expiryLabel(new Date(Date.now() + 3 * 86400000 - 1000).toISOString())).toBe("Expires in 3 days");
  });
});
