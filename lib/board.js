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

export const matches = (card, query) =>
  !query || [card.title, card.note, ...card.tags].join(" ").toLowerCase().includes(query.toLowerCase());

export function moveLocal(cards, id, col, index) {
  const card = cards.find((c) => c.id === id);
  const rest = cards.filter((c) => c !== card);
  const target = rest.filter((c) => c.col === col)[index];
  const moved = { ...card, col };
  if (!target) return [...rest, moved];
  rest.splice(rest.indexOf(target), 0, moved);
  return rest;
}

export const extractUrls = (text) => [...new Set((text.match(/https?:\/\/[^\s<>]+/g) || []).map((u) => u.replace(/[.,;:!?)\]]+$/, "")))];
