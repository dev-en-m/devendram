import { request } from "./api";

const format = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export const monthYear = (value) => format.format(new Date(value));

export const statusLabel = (essay) => (essay.published_at ? `Published ${monthYear(essay.published_at)}` : "Draft");

const MESSAGES = {
  "slug taken": "That slug is taken.",
  invalid: "Check the title, the slug, and the text.",
  empty: "Write some text first.",
  "not found": "That essay no longer exists.",
};

export const describeError = (error) => MESSAGES[error.message] ?? "Something went wrong. Try again.";

const NAMES = { 401: "unauthorized", 404: "not found" };

async function check(res) {
  if (res.ok) return res.json();
  throw new Error(NAMES[res.status] ?? "failed");
}

export const listEssays = async (token) => check(await request("/api/essays", { token }));

export const getEssay = async (token, id) => check(await request(`/api/essays/${id}`, { token }));
