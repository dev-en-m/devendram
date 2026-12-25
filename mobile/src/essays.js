import { request } from "./api";

const NAMES = { 401: "unauthorized", 404: "not found", 400: "invalid", 409: "slug taken" };

export async function check(res, overrides = {}) {
  if (res.ok) return res.json();
  throw new Error({ ...NAMES, ...overrides }[res.status] ?? "failed");
}

export const listEssays = async (token) => check(await request("/api/essays", { token }));

export const getEssay = async (token, id) => check(await request(`/api/essays/${id}`, { token }));

export async function saveEssay(token, { id, title, body, slug }) {
  const res = await request(id ? `/api/essays/${id}` : "/api/essays", {
    method: id ? "PATCH" : "POST",
    token,
    body: { title, body, ...(slug ? { slug } : {}) },
  });
  return check(res);
}

export const publishEssay = async (token, id) =>
  check(await request(`/api/essays/${id}/publish`, { method: "POST", token }), { 400: "empty" });

export const unpublishEssay = async (token, id) =>
  check(await request(`/api/essays/${id}/publish`, { method: "DELETE", token }));

export async function deleteEssay(token, id) {
  const res = await request(`/api/essays/${id}`, { method: "DELETE", token });
  if (!res.ok) await check(res);
}
