export const books = [
  {
    slug: "the-speed-limit-is-memory",
    title: "The Speed Limit Is Memory",
    summary:
      "What I learned when I ran a language model on a free graphics processor. For software engineers who have never looked inside a language model.",
    pages: 33,
    date: "2026-12-23",
  },
  {
    slug: "lead-flow",
    title: "Lead Flow: Durable n8n Workflows",
    summary:
      "A step-by-step guide to duplicate-proof workflows, crash recovery, and honest load tests, with n8n and PostgreSQL.",
    pages: 33,
    date: "2026-12-14",
  },
];

export const bookFile = (slug) => `/books/${slug}.pdf`;
export const bookCover = (slug) => `/images/books/${slug}.jpg`;

export function mergeBooks(rows) {
  const uploaded = (rows ?? []).map((row) => ({ ...row, date: row.published_at }));
  const kept = books.filter(({ slug }) => !uploaded.some((book) => book.slug === slug));
  return [...uploaded, ...kept.map((book) => ({ ...book, cover: bookCover(book.slug) }))].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date)
  );
}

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
