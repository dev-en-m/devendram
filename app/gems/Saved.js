"use client";

import { useCallback, useEffect, useState } from "react";
import { clearToken, getToken, listBookmarks, removeBookmark, setPublic } from "../../lib/api.js";
import { dayLabel, groupByDay, todayOnly } from "./days.js";

export default function Saved({ today = false }) {
  const [token, setTokenState] = useState(null);
  const [items, setItems] = useState(null);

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

  const change = async (action) => {
    await action;
    load(token);
  };

  return (
    <section data-saved aria-labelledby="saved-heading">
      <h2 id="saved-heading">{today ? "Today" : "Saved"}</h2>
      {groupByDay(shown).map(([day, rows]) => (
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
                {token && !today && (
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
      {token && !today && (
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
