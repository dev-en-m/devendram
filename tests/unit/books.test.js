import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { bookCover, bookFile, books, mergeBooks, toSlug } from "../../shared/books.js";

test("each book has its details and a slug that the API accepts", () => {
  expect(books.length).toBeGreaterThan(0);
  for (const { slug, title, summary, pages, date } of books) {
    expect(slug).toMatch(/^[a-z0-9-]{1,80}$/);
    expect(title && summary).toBeTruthy();
    expect(pages).toBeGreaterThan(0);
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
});

test("each book has one PDF file, and each PDF file has a book", () => {
  expect(books.map(({ slug }) => `${slug}.pdf`).sort()).toEqual(readdirSync("public/books").sort());
});

test("each book has one cover image, and each cover image has a book", () => {
  expect(books.map(({ slug }) => bookCover(slug)).sort()).toEqual(readdirSync("public/images/books").map((name) => `/images/books/${name}`).sort());
});

test("the newest book is first", () => {
  const dates = books.map(({ date }) => date);
  expect(dates).toEqual([...dates].sort().reverse());
});

test("bookFile gives the path of the PDF", () => {
  expect(bookFile("lead-flow")).toBe("/books/lead-flow.pdf");
});

test("mergeBooks shows uploaded books first by date, and an uploaded book replaces the one with the same slug", () => {
  const row = (slug, published_at) => ({ slug, title: slug, published_at, cover: `api/${slug}` });
  const all = mergeBooks([row("lead-flow", "2026-12-24T10:00:00Z"), row("older", "2026-12-01T10:00:00Z")]);
  expect(all.map(({ slug, cover }) => [slug, cover])).toEqual([
    ["lead-flow", "api/lead-flow"],
    ["the-speed-limit-is-memory", "/images/books/the-speed-limit-is-memory.jpg"],
    ["older", "api/older"],
  ]);
});

test("mergeBooks gives the books of the repo when the API does not answer", () => {
  expect(mergeBooks(null).map(({ slug }) => slug)).toEqual(books.map(({ slug }) => slug));
});

test("toSlug makes a slug that the API accepts", () => {
  expect(toSlug(" Measure First ")).toBe("measure-first");
  expect(toSlug("Café: 100% -- Go!")).toBe("cafe-100-go");
  expect(toSlug("lead-flow")).toBe("lead-flow");
  expect(toSlug(`${"a".repeat(79)} b`)).toBe("a".repeat(79));
  expect(toSlug("!?")).toBe("");
});
