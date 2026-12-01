"use client";

import { useCallback, useEffect, useState } from "react";
import { clearToken, getToken, listBookmarks, removeBookmark, setPublic } from "../../lib/api.js";
import { dayLabel, groupByDay, todayOnly } from "./days.js";
import { FILTERS, bySource } from "./filter.js";

export default function Saved({ today = false }) {
  const [token, setTokenState] = useState(null);
  const [items, setItems] = useState(null);
  const [source, setSource] = useState("all");

  const load = useCallback(async (value) => {
    try {
      setItems(await listBookmarks(value));
    } catch (error) {
      if (error.message === "unauthorized") {
        clearToken();
        setTokenState(null);
        return load(null);
      }
      setItems([]);
    }
  }, []);

  useEffect(() => {
    const stored = getToken();
    setTokenState(stored);
    load(stored);
  }, [load]);

  const shown = today && items ? todayOnly(items) : items;
  if (!shown?.length) return null;
  const owner = Boolean(token) && !today;
  const visible = owner ? bySource(shown, source) : shown;

  const change = async (action) => {
    await action;
    load(token);
  };

  return (
    <section data-saved aria-labelledby="saved-heading">
      <h2 id="saved-heading">{today ? "Today" : "Saved"}</h2>
      {owner && (
        <p role="group" aria-label="Filter by source" className="filter">
          {FILTERS.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={source === value} onClick={() => setSource(value)}>
              {label}
            </button>
          ))}
        </p>
      )}
      {owner && visible.length === 0 && (
        <p className="muted">Nothing saved from {FILTERS.find((f) => f.value === source).label}.</p>
      )}
      {groupByDay(visible).map(([day, rows]) => (
        <div key={day}>
          {!today && (
            <h3>
              <time dateTime={day}>{dayLabel(day)}</time>
            </h3>
          )}
          <ul>
            {rows.map((item) => (
              <li key={item.id}>
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.title || item.url}
                </a>
                {owner && (
                  <span className="controls">
                    <button type="button" onClick={() => change(setPublic(token, item.id, !item.is_public))}>
                      {item.is_public ? "Make private" : "Make public"}
                    </button>
                    <button type="button" onClick={() => change(removeBookmark(token, item.id))}>
                      Delete
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {owner && (
        <p>
          <button
            type="button"
            onClick={() => {
              clearToken();
              setTokenState(null);
              load(null);
            }}
          >
            Log out
          </button>
        </p>
      )}
    </section>
  );
}
