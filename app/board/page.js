"use client";

import { useEffect, useRef, useState } from "react";
import { clearToken, createCard, deleteCard, getToken, listBoard, moveCard, updateCard } from "../../lib/api.js";
import { COLUMNS, extractUrls, matches, moveLocal, tagsToText, textToTags } from "../../lib/board.js";

const colIndex = (cards, col, id) => cards.filter((c) => c.col === col).findIndex((c) => c.id === id);

export default function Board() {
  const [phase, setPhase] = useState("checking");
  const [token, setToken] = useState(null);
  const [cards, setCards] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState({ title: "", note: "", tags: "" });
  const [adding, setAdding] = useState(null);
  const [drag, setDrag] = useState(null);
  const [drop, setDrop] = useState(null);
  const [toast, setToast] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const deleted = useRef(null);
  const timer = useRef();

  const fail = (error) => {
    if (error.message === "unauthorized") {
      clearToken();
      setPhase("login");
    } else {
      show("Something went wrong. The board is loading again.");
    }
  };

  const show = (message, undo = false) => {
    setToast({ message, undo });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 5000);
  };

  const reload = (value = token) => listBoard(value).then(setCards, fail);

  useEffect(() => {
    const stored = getToken();
    setToken(stored);
    if (!stored) return setPhase("login");
    listBoard(stored).then(
      (rows) => {
        setCards(rows);
        setPhase("ready");
      },
      (error) => {
        setPhase("ready");
        fail(error);
      }
    );
  }, []);

  useEffect(() => {
    if (focusId === null) return;
    document.querySelector(`[data-id="${focusId}"] .board-title`)?.focus();
    setFocusId(null);
  }, [focusId, cards]);

  const act = async (request) => {
    try {
      await request();
    } catch (error) {
      fail(error);
      reload();
    }
  };

  const place = (id, col, index, message) => {
    setCards((current) => moveLocal(current, id, col, index));
    setFocusId(id);
    if (message) show(message);
    return act(() => moveCard(token, id, col, index));
  };

  const step = (card, direction) => {
    const target = COLUMNS[COLUMNS.findIndex((c) => c.id === card.col) + direction];
    setEditing(null);
    place(card.id, target.id, 999, `Moved to ${target.name}`);
  };

  const shift = (card, direction) => {
    const index = colIndex(cards, card.col, card.id) + direction;
    setEditing(null);
    place(card.id, card.col, index);
  };

  const open = (card) => {
    setEditing(card.id);
    setMode("view");
    setAdding(null);
    setForm({ title: card.title, note: card.note, tags: tagsToText(card.tags) });
  };

  const close = () => {
    setFocusId(editing);
    setEditing(null);
  };

  const save = (card) => {
    const title = form.title.trim();
    if (!title) return;
    const fields = { title, note: form.note.trim(), tags: textToTags(form.tags) };
    setCards((current) => current.map((c) => (c.id === card.id ? { ...c, ...fields } : c)));
    setEditing(null);
    setFocusId(card.id);
    act(() => updateCard(token, card.id, fields));
  };

  const remove = (card) => {
    deleted.current = { card, index: colIndex(cards, card.col, card.id) };
    setCards((current) => current.filter((c) => c.id !== card.id));
    setEditing(null);
    show("Card deleted", true);
    act(() => deleteCard(token, card.id));
  };

  const undo = () => {
    const { card, index } = deleted.current;
    setToast(null);
    act(async () => {
      await createCard(token, { col: card.col, title: card.title, note: card.note, tags: card.tags, index });
      await reload();
    });
  };

  const add = async (event, col) => {
    event.preventDefault();
    const field = event.currentTarget.elements.title;
    const title = field.value.trim();
    if (!title) return field.focus();
    field.value = "";
    try {
      const created = await createCard(token, { col, title });
      setCards((current) => [...current, created]);
    } catch (error) {
      fail(error);
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape" && (editing !== null || adding)) {
      setEditing(null);
      setAdding(null);
    } else if (event.target.name === "title" && event.key === "Enter" && !event.shiftKey && event.target.form.dataset.col) {
      event.preventDefault();
      event.target.form.requestSubmit();
    }
  };

  const onDragOver = (event, col) => {
    if (drag === null) return;
    event.preventDefault();
    const items = [...event.currentTarget.querySelectorAll(".board-card:not(.dragging)")];
    const after = items.findIndex((item) => {
      const box = item.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    const index = after < 0 ? items.length : after;
    setDrop((current) => (current?.col === col && current.index === index ? current : { col, index }));
  };

  const onDrop = (event) => {
    event.preventDefault();
    if (drag !== null && drop) place(drag, drop.col, drop.index);
    setDrag(null);
    setDrop(null);
  };

  if (phase === "checking") return <h1>Board</h1>;

  if (phase === "login") {
    return (
      <>
        <h1>Board</h1>
        <p>
          <a href="/login.html?next=/board.html">Log in</a> to see the board.
        </p>
      </>
    );
  }

  const renderLinks = (card) =>
    extractUrls(card.note).map((url) => (
      <div key={url} className="board-link">
        <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
        <button type="button" onClick={() => navigator.clipboard.writeText(url).catch(() => {})}>Copy link</button>
      </div>
    ));

  const renderCard = (card) => {
    return (
      <li
        key={card.id}
        className={`board-card${drag === card.id ? " dragging" : ""}`}
        data-id={card.id}
        draggable={!query}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", String(card.id));
          setDrag(card.id);
        }}
        onDragEnd={() => {
          setDrag(null);
          setDrop(null);
        }}
      >
        <button type="button" className="board-title" onClick={() => open(card)}>
          {card.title}
        </button>
        {renderLinks(card)}
        {card.note && <div className="board-note">{card.note}</div>}
        {card.tags.length > 0 && <div className="board-meta">{tagsToText(card.tags)}</div>}
      </li>
    );
  };

  const renderModal = () => {
    const card = cards.find((c) => c.id === editing);
    if (!card) return null;
    const position = colIndex(cards, card.col, card.id);
    const count = cards.filter((c) => c.col === card.col).length;
    const at = COLUMNS.findIndex((c) => c.id === card.col);
    const prev = COLUMNS[at - 1];
    const next = COLUMNS[at + 1];
    const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });
    return (
      <dialog
        className="board-modal"
        aria-label={card.title}
        onKeyDown={(event) => {
          if (mode === "edit" && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            save(card);
          }
        }}
        ref={(node) => node && !node.open && node.showModal()}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        {mode === "edit" ? (
          <div className="board-edit">
            <label>
              Title
              <textarea rows={2} autoFocus value={form.title} onChange={set("title")} />
            </label>
            <label>
              Note
              <textarea rows={6} value={form.note} onChange={set("note")} />
            </label>
            <label>
              Tags, split with · or a comma
              <input value={form.tags} onChange={set("tags")} />
            </label>
            <div className="board-row">
              <button type="button" className="board-save" onClick={() => save(card)}>
                Save
              </button>
              <button type="button" onClick={close}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="board-detail">
            <p className="board-meta">{COLUMNS[at].name}</p>
            <h2>{card.title}</h2>
            {card.note && <div className="board-note">{card.note}</div>}
            {renderLinks(card)}
            {card.tags.length > 0 && <div className="board-meta">{tagsToText(card.tags)}</div>}
            <div className="board-row">
              <button type="button" className="board-save" autoFocus onClick={() => setMode("edit")}>
                Edit
              </button>
              <button type="button" onClick={close}>
                Close
              </button>
              <button type="button" className="board-end" onClick={() => remove(card)}>
                Delete
              </button>
            </div>
            <div className="board-row">
              <button type="button" disabled={!prev} aria-label={prev ? `Move to ${prev.name}` : "Move left"} onClick={() => step(card, -1)}>
                ← {prev?.name}
              </button>
              <button type="button" disabled={position === 0} onClick={() => shift(card, -1)}>
                Move up
              </button>
              <button type="button" disabled={position === count - 1} onClick={() => shift(card, 1)}>
                Move down
              </button>
              <button type="button" disabled={!next} aria-label={next ? `Move to ${next.name}` : "Move right"} onClick={() => step(card, 1)}>
                {next?.name} →
              </button>
            </div>
          </div>
        )}
      </dialog>
    );
  };

  return (
    <>
      <h1>Board</h1>
      <p>What I am working on, what is next, and what is done.</p>
      <p className="muted">Drag a card to move it. You can also open a card and use the buttons.</p>
      <p>
        <input type="search" aria-label="Search cards" placeholder="Search cards or tags" value={query} onChange={(e) => setQuery(e.target.value)} />
      </p>
      <div className="board" onKeyDown={onKeyDown}>
        {COLUMNS.map((col) => {
          const list = cards.filter((c) => c.col === col.id);
          const shown = list.filter((c) => matches(c, query));
          const items = shown.map((card) => renderCard(card));
          if (drop?.col === col.id) items.splice(drop.index, 0, <li key="drop" className="board-drop" aria-hidden="true" />);
          return (
            <section key={col.id} className="board-col" aria-labelledby={`h-${col.id}`}>
              <h2 id={`h-${col.id}`}>
                {col.name}
                <span>{query ? `${shown.length} of ${list.length}` : list.length}</span>
              </h2>
              <ul className="board-list" onDragOver={(e) => onDragOver(e, col.id)} onDrop={onDrop}>
                {items}
                {!shown.length && !drop && <li className="board-empty">{query ? "No cards match." : "Nothing here yet."}</li>}
              </ul>
              {adding === col.id ? (
                <form data-col={col.id} onSubmit={(e) => add(e, col.id)}>
                  <textarea name="title" rows={2} autoFocus aria-label="New card title" placeholder="What needs doing?" />
                  <div className="board-row">
                    <button type="submit" className="board-save">
                      Add card
                    </button>
                    <button type="button" onClick={() => setAdding(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAdding(col.id);
                    setEditing(null);
                  }}
                >
                  + Add a card
                </button>
              )}
            </section>
          );
        })}
      </div>
      {renderModal()}
      {toast && (
        <p className="board-toast" role="status">
          {toast.message}
          {toast.undo && (
            <button type="button" onClick={undo}>
              Undo
            </button>
          )}
        </p>
      )}
    </>
  );
}
