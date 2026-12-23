"use client";

import { useEffect, useState } from "react";
import {
  clearToken,
  deleteBook,
  getToken,
  listBooks,
  publishBook,
  saveBook,
  saveBookFiles,
  unpublishBook,
} from "../../lib/api.js";
import { bookMessages, MAX_PDF, toSlug } from "../../shared/books.js";
import { describeError, statusLabel } from "../../shared/essays.js";
import { readPdf } from "./pdf.js";

const blank = { id: null, title: "", summary: "", slug: "", pages: null, published_at: null };

export default function Upload() {
  const [phase, setPhase] = useState("checking");
  const [token, setToken] = useState(null);
  const [books, setBooks] = useState([]);
  const [draft, setDraft] = useState(null);
  const [form, setForm] = useState(0);
  const [files, setFiles] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);

  const fail = (error) => {
    if (error.message === "unauthorized") {
      clearToken();
      setPhase("login");
    } else {
      setMessage(describeError(error, bookMessages));
    }
  };

  useEffect(() => {
    const stored = getToken();
    setToken(stored);
    if (!stored) return setPhase("login");
    listBooks(stored)
      .then(setBooks)
      .then(() => setPhase("ready"))
      .catch((error) => {
        setPhase("ready");
        fail(error);
      });
  }, []);

  const run = (work) => async () => {
    setBusy(true);
    setMessage("");
    try {
      setMessage((await work()) ?? "");
      setBooks(await listBooks(token));
    } catch (error) {
      fail(error);
    }
    setBusy(false);
  };

  const open = (book) => {
    setDraft(book);
    setForm((n) => n + 1);
    setFiles(null);
    setDirty(false);
    setMessage("");
    setConfirming(false);
  };

  const change = (field) => (event) => {
    setDraft({ ...draft, [field]: event.target.value });
    setDirty(true);
  };

  const select = async (event) => {
    const [file] = event.target.files;
    setFiles(null);
    setMessage("");
    if (!file) return;
    if (file.size > MAX_PDF) return setMessage(bookMessages["too large"]);
    setBusy(true);
    try {
      const { title, ...rest } = await readPdf(file);
      setFiles({ file, ...rest });
      setDraft((current) => ({ ...current, title: current.title || title }));
      setDirty(true);
    } catch {
      setMessage(bookMessages.unreadable);
    }
    setBusy(false);
  };

  const store = async () => {
    let saved = await saveBook(token, draft);
    setDraft(saved);
    if (files) saved = await saveBookFiles(token, saved.id, files);
    setDraft(saved);
    setFiles(null);
    setDirty(false);
    return saved;
  };

  const save = run(async () => {
    await store();
    return "Saved";
  });

  const publish = run(async () => {
    const { id } = dirty || !draft.id ? await store() : draft;
    setDraft(await publishBook(token, id));
    return "Published";
  });

  const unpublish = run(async () => {
    setDraft({ ...draft, published_at: (await unpublishBook(token, draft.id)).published_at });
    return "Unpublished";
  });

  const remove = run(async () => {
    await deleteBook(token, draft.id);
    open(null);
  });

  if (phase === "checking") return <h1>Upload</h1>;

  if (phase === "login") {
    return (
      <>
        <h1>Upload</h1>
        <p>
          <a href="/login.html?next=/upload.html">Log in</a> to upload a book.
        </p>
      </>
    );
  }

  const pages = files?.pages ?? draft?.pages;

  return (
    <>
      <h1>Upload</h1>
      <p>
        <button type="button" className="action" disabled={busy} onClick={() => open(blank)}>
          New book
        </button>
      </p>
      <ul className="essay-list">
        {books.map((book) => (
          <li key={book.id}>
            <button type="button" disabled={busy} onClick={() => open(book)}>
              {book.title}
            </button>{" "}
            <span className="muted">{statusLabel(book)}</span>
          </li>
        ))}
      </ul>
      {draft && (
        <form key={form} className="editor" onSubmit={(event) => event.preventDefault()}>
          <label>
            PDF file
            <input type="file" accept="application/pdf" disabled={busy} onChange={select} />
          </label>
          {files && <img className="book-cover" src={files.preview} alt="Cover" />}
          <p className="muted">{pages ? `${pages} pages` : "15 MB or less. The first page becomes the cover."}</p>
          <label>
            Title
            <input value={draft.title} maxLength={200} onChange={change("title")} />
          </label>
          <label>
            Summary
            <textarea rows={4} value={draft.summary} maxLength={500} onChange={change("summary")} />
          </label>
          <label>
            Slug (optional, you cannot change it later)
            <input
              value={draft.slug}
              maxLength={80}
              readOnly={Boolean(draft.id)}
              onChange={change("slug")}
              onBlur={() => setDraft((current) => ({ ...current, slug: toSlug(current.slug) }))}
            />
          </label>
          <p>
            <button type="button" disabled={busy} onClick={save}>
              Save
            </button>
            {draft.published_at ? (
              <button type="button" disabled={busy} onClick={unpublish}>
                Unpublish
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={publish}>
                Publish
              </button>
            )}
            {draft.id && (
              <button type="button" disabled={busy} onClick={confirming ? remove : () => setConfirming(true)}>
                {confirming ? "Confirm delete" : "Delete"}
              </button>
            )}
          </p>
          {dirty && <p className="muted">Unsaved changes</p>}
        </form>
      )}
      <p role="status">{message}</p>
    </>
  );
}
