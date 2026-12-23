import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { bookFile, books } from "../../shared/books.js";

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

test("the newest book is first", () => {
  const dates = books.map(({ date }) => date);
  expect(dates).toEqual([...dates].sort().reverse());
});

test("bookFile gives the path of the PDF", () => {
  expect(bookFile("lead-flow")).toBe("/books/lead-flow.pdf");
});
