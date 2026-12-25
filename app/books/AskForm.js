"use client";

import { useRef, useState } from "react";
import { saveReader } from "../../lib/api.js";

const messages = {
  invalid: "Check the email address",
  limit: "There are too many requests now. Try again tomorrow.",
  failed: "The email was not sent. Try again later.",
};

export default function AskForm({ books }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const field = useRef(null);
  const invalid = problem === "invalid";

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = form.get("email");
    setBusy(true);
    setProblem(null);
    setSentTo(null);
    try {
      await saveReader(email, form.get("book"));
      setSentTo(email);
    } catch ({ message }) {
      setProblem(message in messages ? message : "failed");
      if (message === "invalid") field.current.focus();
    }
    setBusy(false);
  }

  return (
    <form className="book-form" aria-label="Get a book" onSubmit={submit}>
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
          onInput={() => setProblem(null)}
        />
      </label>
      {problem && (
        <p id="book-error" role="alert">
          {messages[problem]}
        </p>
      )}
      <p id="book-note" className="muted">
        I will email you a link to the book. I will also email you when I publish a new book. You can unsubscribe at any
        time.
      </p>
      <button type="submit" className="action" disabled={busy}>
        Email me the link
      </button>
      <p role="status">{sentTo && `Check your inbox. I sent a link to ${sentTo}. It works for 24 hours.`}</p>
    </form>
  );
}
