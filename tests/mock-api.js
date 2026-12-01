const api = "http://api.test";
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, content-type",
  "access-control-allow-methods": "GET, POST, PATCH, DELETE",
};

async function mockApi(page, initial) {
  let rows = initial;
  await page.route(`${api}/**`, async (route) => {
    const request = route.request();
    const headers = { ...cors, "content-type": "application/json" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const bearer = request.headers().authorization;
    if (bearer && bearer !== "Bearer e2e-token") return route.fulfill({ status: 401, headers, body: "{}" });
    const parts = new URL(request.url()).pathname.split("/");
    const id = Number(parts[3]);
    if (parts[4] === "share") {
      if (request.method() === "POST") {
        const share = { share_id: "abcDEF123456", share_expires_at: new Date(Date.now() + 7 * 86400000).toISOString() };
        rows = rows.map((r) => (r.id === id ? { ...r, ...share } : r));
        return route.fulfill({ status: 200, headers, body: JSON.stringify(share) });
      }
      rows = rows.map((r) => (r.id === id ? { ...r, share_id: null, share_expires_at: null } : r));
      return route.fulfill({ status: 204, headers });
    }
    if (request.method() === "PATCH") {
      rows = rows.map((r) => (r.id === id ? { ...r, ...request.postDataJSON() } : r));
      return route.fulfill({ status: 200, headers, body: "{}" });
    }
    if (request.method() === "DELETE") {
      rows = rows.filter((r) => r.id !== id);
      return route.fulfill({ status: 204, headers });
    }
    const visible = bearer ? rows : rows.filter((r) => r.is_public);
    return route.fulfill({ status: 200, headers, body: JSON.stringify(visible) });
  });
}

module.exports = { api, mockApi };
