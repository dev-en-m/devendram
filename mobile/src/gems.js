import { request } from "./api";

const zone = "Asia/Kolkata";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: zone });
const label = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export function groupByDay(rows) {
  const groups = new Map();
  for (const row of rows) {
    const day = dayKey.format(new Date(row.created_at));
    groups.set(day, [...(groups.get(day) ?? []), row]);
  }
  return [...groups];
}

export function dayLabel(day) {
  return label.format(new Date(`${day}T00:00:00Z`));
}

export const shareUrl = (shareId) => `https://devendram.com/gems/${shareId}`;

export async function listBookmarks(token) {
  const res = await request("/api/bookmarks", { token });
  if (res.status === 401) throw new Error("unauthorized");
  if (!res.ok) throw new Error("failed");
  return res.json();
}

export async function setPublic(token, id, isPublic) {
  return (await request(`/api/bookmarks/${id}`, { method: "PATCH", token, body: { is_public: isPublic } })).ok;
}

export async function removeBookmark(token, id) {
  return (await request(`/api/bookmarks/${id}`, { method: "DELETE", token })).ok;
}

export async function createShare(token, id) {
  const res = await request(`/api/bookmarks/${id}/share`, { method: "POST", token });
  if (!res.ok) throw new Error("failed");
  return res.json();
}

export async function stopShare(token, id) {
  return (await request(`/api/bookmarks/${id}/share`, { method: "DELETE", token })).ok;
}
