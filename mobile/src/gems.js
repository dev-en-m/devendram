import { request } from "./api";
import { shareUrl as shareUrlFor } from "../../shared/share.js";

export const shareUrl = (shareId) => shareUrlFor("https://devendram.com", shareId);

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
