"use client";

import { useRef, useState } from "react";
import { saveReader } from "../../lib/api.js";

const messages = {
  invalid: "Check the email address",
  limit: "There are too many requests now. Try again tomorrow.",
  failed: "The email was not sent. Try again later.",
};

export default function AskForm({ book }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const field = useRef(null);
  const invalid = problem === "invalid";

  async function submit(event) {
    event.preventDefault();
    const email = field.current.value;
    setBusy(true);
    setProblem(null);
    setSentTo(null);
    try {
      await saveReader(email, book.slug);
      setSentTo(email);
    } catch ({ message }) {
      setProblem(message in messages ? message : "failed");
      if (message === "invalid") field.current.focus();
    }
    setBusy(false);
  }

  return (
    <form className="book-form" aria-labelledby="book-title" onSubmit={submit}>
      <h2 id="book-title">{book.title}</h2>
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
      <div className="board-row">
        <button type="submit" className="action" disabled={busy}>
          Email me the link
        </button>
        <button type="button" onClick={(event) => event.currentTarget.closest("dialog").close()}>
          Close
        </button>
      </div>
      <p role="status">{sentTo && `Check your inbox. I sent a link to ${sentTo}. It works for 24 hours.`}</p>
    </form>
  );
}
