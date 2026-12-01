const defaults = { apiUrl: "https://api.devendram.com", token: "" };

export async function initOptions({ doc, storage }) {
  const apiUrl = doc.getElementById("apiUrl");
  const token = doc.getElementById("token");
  const status = doc.getElementById("status");
  const saved = await storage.get(defaults);
  apiUrl.value = saved.apiUrl;
  token.value = saved.token;
  doc.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    await storage.set({ apiUrl: apiUrl.value, token: token.value });
    status.textContent = "Saved";
  });
}
