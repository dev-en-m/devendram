export const toSlug = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");

export const MAX_PDF = 15 * 1024 * 1024;

export const bookMessages = {
  "slug taken": "That slug is taken.",
  invalid: "Check the title, the summary, and the slug.",
  "not ready": "Select a PDF and write a summary first.",
  "bad file": "The API did not accept this PDF.",
  "too large": "The PDF is larger than 15 MB.",
  unreadable: "The page cannot read this file. Select a PDF file.",
  "not found": "That book no longer exists.",
};
