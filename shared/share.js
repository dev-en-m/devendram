export const shareUrl = (origin, hash) => `${origin}/gems/${hash}`;

export function expiryLabel(expiresAt, now = new Date()) {
  const ms = new Date(expiresAt) - now;
  if (ms <= 0) return "Expired";
  const days = Math.ceil(ms / 86400000);
  return `Expires in ${days} ${days === 1 ? "day" : "days"}`;
}
