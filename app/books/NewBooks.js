"use client";

import { useBooks } from "./useBooks.js";

export default function NewBooks({ initial }) {
  const books = useBooks(initial);
  if (!books.length) return null;
  return (
    <section className="gems-section" aria-labelledby="books-heading">
      <h2 id="books-heading">Books</h2>
      <ul>
        {books.slice(0, 3).map(({ slug, title }) => (
          <li key={slug}>
            <a href="/books.html">{title}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
