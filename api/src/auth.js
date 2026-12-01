import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value) => createHash("sha256").update(value).digest();

export function isOwner(request) {
  const expected = process.env.API_TOKEN;
  const token = request.headers.authorization?.replace(/^Bearer /, "");
  if (!expected || !token) return false;
  return timingSafeEqual(digest(token), digest(expected));
}
