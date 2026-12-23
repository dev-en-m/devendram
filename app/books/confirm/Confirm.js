"use client";

import { useState } from "react";
import { bookPdf, confirmReader } from "../../../lib/api.js";

function download(file) {
  const link = document.createElement("a");
  link.href = file;
  link.download = "";
  link.click();
}

export default function Confirm() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [book, setBook] = useState(null);

  async function confirm() {
    setBusy(true);
    setProblem(null);
    try {
      const token = window.location.hash.slice(1);
      const { title } = await confirmReader(token);
      const file = bookPdf(token);
      setBook({ title, file });
      download(file);
    } catch ({ message }) {
      setProblem(message === "invalid" ? "invalid" : "failed");
    }
    setBusy(false);
  }

  return (
    <>
      <p>
        <button type="button" className="action" disabled={busy} onClick={confirm}>
          Confirm and download
        </button>
      </p>
      {problem && (
        <p role="alert">
          {problem === "invalid" ? (
            <>
              This link is not valid, or it is older than 24 hours. <a href="/books.html">Ask for a new link</a>.
            </>
          ) : (
            "The confirmation did not work. Try again."
          )}
        </p>
      )}
      <p role="status">
        {book && (
          <>
            Thank you. The download of {book.title} started. If it did not, <a href={book.file} download>open the PDF</a>.
          </>
        )}
      </p>
    </>
  );
}
