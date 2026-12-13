import { request } from "./api";

export const COLUMNS = [
  { id: "ideas", name: "Ideas" },
  { id: "todo", name: "To do" },
  { id: "doing", name: "Doing" },
  { id: "done", name: "Done" },
];

export const tagsToText = (tags) => tags.join(" · ");

export const textToTags = (text) =>
  text
    .split(/[·,]/)
    .map((tag) => tag.trim())
    .filter(Boolean);

const URL = /(https?:\/\/[^\s]*[^\s.,;:!?)])/;

export const splitLinks = (text) =>
  text
    .split(URL)
    .map((part, i) => (i % 2 ? { text: part, url: part } : { text: part }))
    .filter((part) => part.text);

const MESSAGES = {
  invalid: "Check the card and try again.",
  "not found": "That card no longer exists.",
};

export const describeError = (error) => MESSAGES[error.message] ?? "Something went wrong. Try again.";

const NAMES = { 401: "unauthorized", 404: "not found", 400: "invalid" };

async function check(res) {
  if (res.status === 204) return undefined;
  if (res.ok) return res.json();
  throw new Error(NAMES[res.status] ?? "failed");
}

export const listBoard = async (token) => check(await request("/api/board", { token }));

export const createCard = async (token, body) => check(await request("/api/board", { method: "POST", token, body }));

export const updateCard = async (token, id, body) =>
  check(await request(`/api/board/${id}`, { method: "PATCH", token, body }));

export const moveCard = async (token, id, col, index) =>
  check(await request(`/api/board/${id}/move`, { method: "PATCH", token, body: { col, index } }));

export const deleteCard = async (token, id) => check(await request(`/api/board/${id}`, { method: "DELETE", token }));
