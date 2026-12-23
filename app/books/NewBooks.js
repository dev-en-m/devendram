"use client";

import { useBooks } from "./useBooks.js";

export default function NewBooks({ initial }) {
  return (
    <ul>
      {useBooks(initial).slice(0, 3).map(({ slug, title }) => (
        <li key={slug}>
          <a href="/books.html">{title}</a>
        </li>
      ))}
    </ul>
  );
}
