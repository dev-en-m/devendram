const BATCH = 200;

export function chromeItems(tree) {
  const items = [];
  let skipped = 0;
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.children) walk(node.children);
      else if (/^https?:/.test(node.url)) {
        items.push({ url: node.url, title: node.title, source: "chrome", created_at: node.dateAdded });
      } else skipped += 1;
    }
  };
  walk(tree);
  return { items, skipped };
}

export async function importItems({ items, fetch, getConfig }) {
  const { apiUrl, token } = await getConfig();
  if (!token) throw new Error("Set the token first");
  const totals = { saved: 0, skipped: 0, added: 0 };
  for (let i = 0; i < items.length; i += BATCH) {
    const res = await fetch(new URL("/api/bookmarks/import", apiUrl).toString(), {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ items: items.slice(i, i + BATCH) }),
    });
    if (!res.ok) throw new Error(`Server answered ${res.status}`);
    const answer = await res.json();
    totals.saved += answer.saved;
    totals.skipped += answer.skipped;
    totals.added += answer.added;
  }
  return totals;
}
