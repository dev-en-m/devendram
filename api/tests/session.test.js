import { afterEach, describe, expect, test } from "bun:test";
import { cookieHeader, hasSession, sessionValue } from "../src/session.js";

const req = (cookie) => ({ headers: cookie === undefined ? {} : { cookie } });
const saved = process.env.API_TOKEN;
afterEach(() => {
  process.env.API_TOKEN = saved;
  delete process.env.COOKIE_DOMAIN;
  process.env.NODE_ENV = "test";
});

describe("sessionValue", () => {
  test("is a hex value that does not contain the token", () => {
    const value = sessionValue();
    expect(value).toMatch(/^[0-9a-f]{64}$/);
    expect(value).not.toContain("test-token");
  });
  test("changes when the token changes", () => {
    const first = sessionValue();
    process.env.API_TOKEN = "another-token";
    expect(sessionValue()).not.toBe(first);
  });
});

describe("hasSession", () => {
  test("accepts the right cookie among others", () => {
    expect(hasSession(req(`a=b; gems_owner=${sessionValue()}; c=d`))).toBe(true);
  });
  test("rejects a missing, wrong, or old cookie", () => {
    expect(hasSession(req())).toBe(false);
    expect(hasSession(req("gems_owner=bad"))).toBe(false);
    const old = sessionValue();
    process.env.API_TOKEN = "rotated-token";
    expect(hasSession(req(`gems_owner=${old}`))).toBe(false);
  });
  test("rejects everything when no token is configured", () => {
    const value = sessionValue();
    delete process.env.API_TOKEN;
    expect(hasSession(req(`gems_owner=${value}`))).toBe(false);
  });
});

describe("cookieHeader", () => {
  test("makes a safe cookie that lasts 30 days", () => {
    const header = cookieHeader("abc");
    expect(header).toBe("gems_owner=abc; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000");
  });
  test("in production it adds Secure and the domain of the site, so the site and the API share it", () => {
    process.env.NODE_ENV = "production";
    expect(cookieHeader("abc")).toBe(
      "gems_owner=abc; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure; Domain=.devendram.com"
    );
    process.env.SITE_URL = "https://example.org";
    expect(cookieHeader("abc")).toContain("Domain=.example.org");
    delete process.env.SITE_URL;
  });
  test("COOKIE_DOMAIN overrides the domain", () => {
    process.env.COOKIE_DOMAIN = ".example.test";
    expect(cookieHeader("abc")).toBe("gems_owner=abc; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000; Domain=.example.test");
  });
  test("an empty value ends the cookie", () => {
    expect(cookieHeader("", 0)).toContain("Max-Age=0");
  });
});
