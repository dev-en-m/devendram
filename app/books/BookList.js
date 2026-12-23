"use client";

import AskForm from "./AskForm";
import { useBooks } from "./useBooks.js";

export default function BookList({ initial }) {
  const books = useBooks(initial);
  return (
    <>
      <section aria-labelledby="books-heading">
        <h1 id="books-heading" className="page-head">Books</h1>
        <p>Short books from the projects I build. They are free PDF files.</p>
        {books.map(({ slug, title, summary, pages, cover }) => (
          <article key={slug} className="work-item book-item">
            <img className="book-cover" src={cover} alt="" width={300} height={480} />
            <div>
              <h2>{title}</h2>
              <p>{summary}</p>
              <p className="thing-date">{pages} pages</p>
            </div>
          </article>
        ))}
      </section>
      {books.length ? <AskForm books={books} /> : <p>The books are not available now. Try again later.</p>}
    </>
  );
}
