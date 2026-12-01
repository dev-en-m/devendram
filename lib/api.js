const KEY = "gems_token";

const base = () => process.env.NEXT_PUBLIC_API_URL ?? "https://api.devendram.com";

export const getToken = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    localStorage.setItem(KEY, token);
  } catch {}
};

export const clearToken = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {}
};

function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body) headers["content-type"] = "application/json";
  return fetch(base() + path, { method, headers, body: body && JSON.stringify(body) });
}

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
