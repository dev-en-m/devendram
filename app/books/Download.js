"use client";

import { useRef, useState } from "react";
import { saveReader } from "../../lib/api.js";
import { bookFile } from "../../shared/books.js";

function download(file) {
  const link = document.createElement("a");
  link.href = file;
  link.download = "";
  link.click();
}

export default function Download({ books }) {
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [file, setFile] = useState(null);
  const field = useRef(null);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const book = form.get("book");
    setBusy(true);
    setFile(null);
    const refused = await saveReader(form.get("email"), book).then(
      () => false,
      (error) => error.message === "invalid"
    );
    setBusy(false);
    setInvalid(refused);
    if (refused) return field.current.focus();
    setFile(bookFile(book));
    download(bookFile(book));
  }

  return (
    <form className="book-form" aria-label="Download a book" onSubmit={submit}>
      <label>
        Book
        <select name="book">
          {books.map(({ slug, title }) => (
            <option key={slug} value={slug}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Email
        <input
          ref={field}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "book-error book-note" : "book-note"}
          onInput={() => setInvalid(false)}
        />
      </label>
      {invalid && (
        <p id="book-error" role="alert">
          Check the email address
        </p>
      )}
      <p id="book-note" className="muted">
        I will email you when I publish a new book. You can unsubscribe at any time.
      </p>
      <button type="submit" className="action" disabled={busy}>
        Download
      </button>
      <p role="status">
        {file && (
          <>
            The download started. If it did not, <a href={file} download>open the PDF</a>.
          </>
        )}
      </p>
    </form>
  );
}
