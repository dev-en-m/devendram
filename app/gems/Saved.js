"use client";

import { useCallback, useEffect, useState } from "react";
import {
  clearToken,
  createShare,
  endSession,
  getToken,
  listBookmarks,
  removeBookmark,
  setPublic,
  stopShare,
} from "../../lib/api.js";
import { expiryLabel, shareUrl } from "../../shared/share.js";
import { dayLabel, groupByDay, todayOnly } from "../../shared/days.js";
import { FILTERS, bySource } from "../../shared/filter.js";

export default function Saved({ today = false, initial = null }) {
  const [token, setTokenState] = useState(null);
  const [items, setItems] = useState(initial);
  const [source, setSource] = useState("all");
  const [notice, setNotice] = useState(null);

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

  const copy = async (item, hash) => {
    const url = shareUrl(window.location.origin, hash);
    try {
      await navigator.clipboard.writeText(url);
      setNotice({ id: item.id, text: "Link copied" });
    } catch {
      setNotice({ id: item.id, text: url });
    }
  };

  const share = async (item) => {
    try {
      const { share_id } = await createShare(token, item.id);
      await copy(item, share_id);
      load(token);
    } catch {
      setNotice({ id: item.id, text: "Could not share" });
    }
  };

  return (
    <section data-saved aria-labelledby="saved-heading">
      <div className="saved-head">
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
      </div>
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
                    {item.share_id ? (
                      <>
                        <button type="button" onClick={() => copy(item, item.share_id)}>
                          Copy link
                        </button>
                        <button type="button" onClick={() => change(stopShare(token, item.id))}>
                          Stop sharing
                        </button>
                        <span className="muted">{expiryLabel(item.share_expires_at)}</span>
                      </>
                    ) : (
                      <button type="button" onClick={() => share(item)}>
                        Share
                      </button>
                    )}
                    <button type="button" onClick={() => change(removeBookmark(token, item.id))}>
                      Delete
                    </button>
                    {notice?.id === item.id && <span className="muted">{notice.text}</span>}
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
              endSession();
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
