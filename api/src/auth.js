import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value) => createHash("sha256").update(value).digest();

export function tokenMatches(token) {
  const expected = process.env.API_TOKEN;
  if (!expected || !token) return false;
  return timingSafeEqual(digest(token), digest(expected));
}

export const isOwner = (request) => tokenMatches(request.headers.authorization?.replace(/^Bearer /, ""));
