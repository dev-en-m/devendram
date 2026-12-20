"use client";

import { useEffect, useRef, useState } from "react";
import {
  clearToken,
  deleteEssay,
  getEssay,
  getToken,
  listEssays,
  publishEssay,
  saveEssay,
  unpublishEssay,
} from "../../lib/api.js";
import { describeError, statusLabel } from "../../shared/essays.js";

const blank = { id: null, title: "", body: "", slug: "", published_at: null };

export default function Write() {
  const [phase, setPhase] = useState("checking");
  const [token, setToken] = useState(null);
  const [essays, setEssays] = useState([]);
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const saveRef = useRef();

  const fail = (error) => {
    if (error.message === "unauthorized") {
      clearToken();
      setPhase("login");
    } else {
      setMessage(describeError(error));
    }
  };

  const refresh = async (value) => setEssays(await listEssays(value));

  useEffect(() => {
    const stored = getToken();
    setToken(stored);
    if (!stored) return setPhase("login");
    listEssays(stored).then(
      (rows) => {
        setEssays(rows);
        setPhase("ready");
      },
      (error) => {
        setPhase("ready");
        fail(error);
      }
    );
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "s") {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const open = (essay) => {
    setDraft(essay);
    setDirty(false);
    setMessage("");
    setConfirming(false);
  };

  const edit = async (id) => {
    try {
      open(await getEssay(token, id));
    } catch (error) {
      fail(error);
    }
  };

  const change = (field) => (event) => {
    setDraft({ ...draft, [field]: event.target.value });
    setDirty(true);
  };

  const save = async () => {
    if (!draft) return null;
    try {
      const saved = await saveEssay(token, draft);
      setDraft(saved);
      setDirty(false);
      setMessage("Saved");
      await refresh(token);
      return saved;
    } catch (error) {
      fail(error);
      return null;
    }
  };
  saveRef.current = save;

  const publish = async () => {
    const saved = dirty || !draft.id ? await save() : draft;
    if (!saved) return;
    try {
      setDraft(await publishEssay(token, saved.id));
      setMessage("Published");
      await refresh(token);
    } catch (error) {
      fail(error);
    }
  };

  const unpublish = async () => {
    try {
      setDraft(await unpublishEssay(token, draft.id));
      setMessage("Unpublished");
      await refresh(token);
    } catch (error) {
      fail(error);
    }
  };

  const remove = async () => {
    if (!confirming) return setConfirming(true);
    try {
      await deleteEssay(token, draft.id);
      open(null);
      await refresh(token);
    } catch (error) {
      fail(error);
    }
  };

  if (phase === "checking") return <h1>Write</h1>;

  if (phase === "login") {
    return (
      <>
        <h1>Write</h1>
        <p>
          <a href="/login.html?next=/write.html">Log in</a> to write.
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Write</h1>
      <p>
        <button type="button" className="action" onClick={() => open(blank)}>
          New essay
        </button>
      </p>
      <ul className="essay-list">
        {essays.map((essay) => (
          <li key={essay.id}>
            <button type="button" onClick={() => edit(essay.id)}>
              {essay.title}
            </button>{" "}
            <span className="muted">{statusLabel(essay)}</span>
            {essay.published_at && (
              <>
                {" "}
                <a href={`/essays/${essay.slug}`}>View</a>
              </>
            )}
          </li>
        ))}
      </ul>
      {draft && (
        <form className="editor" onSubmit={(event) => event.preventDefault()}>
          <label>
            Title
            <input value={draft.title} onChange={change("title")} />
          </label>
          <label>
            Text
            <textarea rows={24} value={draft.body} onChange={change("body")} />
          </label>
          <p className="muted">Plain text. A blank line starts a new paragraph. Web links become clickable.</p>
          <label>
            Slug (optional)
            <input value={draft.slug} onChange={change("slug")} />
          </label>
          <p>
            <button type="button" onClick={save}>
              Save
            </button>
            {draft.published_at ? (
              <button type="button" onClick={unpublish}>
                Unpublish
              </button>
            ) : (
              <button type="button" onClick={publish}>
                Publish
              </button>
            )}
            {draft.id && (
              <button type="button" onClick={remove}>
                {confirming ? "Confirm delete" : "Delete"}
              </button>
            )}
          </p>
          {dirty && <p className="muted">Unsaved changes</p>}
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
