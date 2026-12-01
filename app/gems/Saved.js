"use client";

import { useCallback, useEffect, useState } from "react";
import { clearToken, getToken, listBookmarks, removeBookmark, setPublic } from "../../lib/api.js";
import { dayLabel, groupByDay } from "./days.js";

export default function Saved() {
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

  if (!items?.length) return null;

  const change = async (action) => {
    await action;
    load(token);
  };

  return (
    <section data-saved aria-labelledby="saved-heading">
      <h2 id="saved-heading">Saved</h2>
      {groupByDay(items).map(([day, rows]) => (
        <div key={day}>
          <h3>
            <time dateTime={day}>{dayLabel(day)}</time>
          </h3>
          <ul>
            {rows.map((item) => (
              <li key={item.id}>
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.title || item.url}
                </a>
                {token && (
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
      {token && (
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
