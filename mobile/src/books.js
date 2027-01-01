import { base, request } from "./api";
import { check } from "./essays";

export const listBooks = async (token) => check(await request("/api/books", { token }));

export const saveBook = async (token, id, { title, summary }) =>
  check(await request(`/api/books/${id}`, { method: "PATCH", token, body: { title, summary } }));

export const publishBook = async (token, id) =>
  check(await request(`/api/books/${id}/publish`, { method: "POST", token }), { 400: "not ready" });

export const unpublishBook = async (token, id) =>
  check(await request(`/api/books/${id}/publish`, { method: "DELETE", token }));

export async function deleteBook(token, id) {
  const res = await request(`/api/books/${id}`, { method: "DELETE", token });
  if (!res.ok) await check(res);
}

export const coverUrl = ({ slug, published_at, updated_at }) =>
  published_at ? `${base()}/api/books/${slug}/cover?v=${Date.parse(updated_at)}` : null;
