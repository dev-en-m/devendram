const KEY = "gems_token";

const base = () => process.env.NEXT_PUBLIC_API_URL ?? "https://api.devendram.com";

export const getToken = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const announce = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("gems-auth"));
};

export const setToken = (token) => {
  try {
    localStorage.setItem(KEY, token);
  } catch {}
  announce();
};

export const clearToken = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  announce();
};

const FLAG = "gems_session";

const sessionFlag = () => {
  try {
    return sessionStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
};

export async function startSession(token) {
  try {
    const res = await fetch(`${base()}/api/session`, {
      method: "POST",
      credentials: "include",
      headers: { authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function endSession() {
  try {
    sessionStorage.removeItem(FLAG);
  } catch {}
  try {
    await fetch(`${base()}/api/session`, { method: "DELETE", credentials: "include" });
  } catch {}
}

export async function ensureSession(token, { force = false } = {}) {
  if (!force && sessionFlag()) return;
  if (await startSession(token)) {
    try {
      sessionStorage.setItem(FLAG, "1");
    } catch {}
  }
}

function request(path, { method = "GET", token, body, signal } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body) headers["content-type"] = "application/json";
  return fetch(base() + path, { method, headers, body: body && JSON.stringify(body), signal });
}

export async function listBookmarks(token) {
  const res = await request("/api/bookmarks", { token });
  if (res.status === 401) throw new Error("unauthorized");
  if (!res.ok) throw new Error("failed");
  return res.json();
}

export const listPublicBookmarks = () => listBookmarks(null).catch(() => null);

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

function check(res, overrides = {}) {
  if (res.ok) return res;
  const names = { 401: "unauthorized", 409: "slug taken", 400: "invalid", 404: "not found", ...overrides };
  throw new Error(names[res.status] ?? "failed");
}

export async function listEssays(token) {
  return check(await request("/api/essays", { token })).json();
}

export async function getEssay(token, id) {
  return check(await request(`/api/essays/${id}`, { token })).json();
}

export async function saveEssay(token, { id, title, body, slug }) {
  const payload = { title, body, ...(slug ? { slug } : {}) };
  const res = await request(id ? `/api/essays/${id}` : "/api/essays", {
    method: id ? "PATCH" : "POST",
    token,
    body: payload,
  });
  return check(res).json();
}

export async function publishEssay(token, id) {
  return check(await request(`/api/essays/${id}/publish`, { method: "POST", token }), { 400: "empty" }).json();
}

export async function unpublishEssay(token, id) {
  return check(await request(`/api/essays/${id}/publish`, { method: "DELETE", token })).json();
}

export async function deleteEssay(token, id) {
  check(await request(`/api/essays/${id}`, { method: "DELETE", token }));
}

export async function listBoard(token) {
  return check(await request("/api/board", { token })).json();
}

export async function createCard(token, card) {
  return check(await request("/api/board", { method: "POST", token, body: card })).json();
}

export async function updateCard(token, id, fields) {
  return check(await request(`/api/board/${id}`, { method: "PATCH", token, body: fields })).json();
}

export async function moveCard(token, id, col, index) {
  return check(await request(`/api/board/${id}/move`, { method: "PATCH", token, body: { col, index } })).json();
}

export async function deleteCard(token, id) {
  check(await request(`/api/board/${id}`, { method: "DELETE", token }));
}

export async function listBooks(token) {
  return check(await request("/api/books", { token })).json();
}

export const publicBooks = () =>
  listBooks(null).then(
    (rows) =>
      rows.map((book) => ({ ...book, cover: `${base()}/api/books/${book.slug}/cover?v=${Date.parse(book.updated_at)}` })),
    () => null
  );

export const bookPdf = (token) => `${base()}/api/books/pdf?token=${encodeURIComponent(token)}`;

export async function saveBook(token, { id, title, summary, slug }) {
  const body = id ? { title, summary } : { title, summary, ...(slug && { slug }) };
  return check(await request(id ? `/api/books/${id}` : "/api/books", { method: id ? "PATCH" : "POST", token, body })).json();
}

async function sendFile(token, path, type, body) {
  const headers = { authorization: `Bearer ${token}`, "content-type": type };
  return check(await fetch(`${base()}/api/books/${path}`, { method: "POST", headers, body }), { 400: "bad file" }).json();
}

export async function saveBookFiles(token, id, { file, pages, cover }) {
  await sendFile(token, `${id}/pdf?pages=${pages}`, "application/pdf", file);
  return sendFile(token, `${id}/cover`, "image/jpeg", cover);
}

export async function publishBook(token, id) {
  return check(await request(`/api/books/${id}/publish`, { method: "POST", token }), { 400: "not ready" }).json();
}

export async function unpublishBook(token, id) {
  return check(await request(`/api/books/${id}/publish`, { method: "DELETE", token })).json();
}

export async function deleteBook(token, id) {
  check(await request(`/api/books/${id}`, { method: "DELETE", token }));
}

export async function saveReader(email, book) {
  const res = await request("/api/books/readers", { method: "POST", body: { email, book }, signal: AbortSignal.timeout(20000) });
  check(res, { 429: "limit" });
}

export async function confirmReader(token) {
  return check(await request("/api/books/readers/confirm", { method: "POST", body: { token } })).json();
}
