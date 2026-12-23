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
