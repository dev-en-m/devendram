import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const THIRTY_DAYS = 30 * 86400;

export const sessionValue = () =>
  createHmac("sha256", process.env.API_TOKEN ?? "").update("owner-view").digest("hex");

const digest = (value) => createHash("sha256").update(value).digest();

export function hasSession(request) {
  if (!process.env.API_TOKEN) return false;
  const given = request.headers.cookie?.match(/(?:^|;\s*)gems_owner=([^;]+)/)?.[1];
  return Boolean(given) && timingSafeEqual(digest(given), digest(sessionValue()));
}

function cookieDomain() {
  if (process.env.COOKIE_DOMAIN) return process.env.COOKIE_DOMAIN;
  if (process.env.NODE_ENV !== "production") return null;
  return `.${new URL(process.env.SITE_URL ?? "https://devendram.com").hostname}`;
}

export function cookieHeader(value, maxAge = THIRTY_DAYS) {
  const parts = [`gems_owner=${value}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAge}`];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  const domain = cookieDomain();
  if (domain) parts.push(`Domain=${domain}`);
  return parts.join("; ");
}
