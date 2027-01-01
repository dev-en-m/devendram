"use client";

import { useState } from "react";
import AskForm from "./AskForm";
import { useBooks } from "./useBooks.js";

const show = (dialog) => dialog?.showModal();

export default function BookList({ initial }) {
  const books = useBooks(initial);
  const [picked, setPicked] = useState(null);
  return (
    <>
      <section aria-labelledby="books-heading">
        <h1 id="books-heading" className="page-head">Books</h1>
        <p>Short books from the projects I build. They are free PDF files.</p>
        {books.length ? (
          <p>Select a cover to get the book by email.</p>
        ) : (
          <p>The books are not available now. Try again later.</p>
        )}
        {books.map((book) => (
          <article key={book.slug} className="work-item book-item">
            <button
              type="button"
              className="book-pick"
              aria-haspopup="dialog"
              aria-label={`Get ${book.title}`}
              onClick={() => setPicked(book)}
            >
              <img className="book-cover" src={book.cover} alt="" width={300} height={480} />
            </button>
            <div>
              <h2>{book.title}</h2>
              <p>{book.summary}</p>
              <p className="thing-date">{book.pages} pages</p>
            </div>
          </article>
        ))}
      </section>
      {picked && (
        <dialog
          ref={show}
          className="board-modal"
          closedby="any"
          aria-labelledby="book-title"
          onClose={() => setPicked(null)}
        >
          <AskForm book={picked} />
        </dialog>
      )}
    </>
  );
}
