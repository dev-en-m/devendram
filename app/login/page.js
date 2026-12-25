"use client";

import { useRef, useState } from "react";
import { ensureSession, listBookmarks, setToken } from "../../lib/api.js";
import { safeNext } from "../../lib/next.js";

export default function Login() {
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const field = useRef(null);

  async function submit(event) {
    event.preventDefault();
    const token = new FormData(event.currentTarget).get("token");
    setBusy(true);
    try {
      await listBookmarks(token);
      setToken(token);
      await ensureSession(token, { force: true });
      window.location.assign(safeNext(window.location.search));
    } catch {
      setFailed(true);
      setBusy(false);
      field.current.focus();
    }
  }

  return (
    <>
      <h1>Log in</h1>
      <form onSubmit={submit}>
        <p>
          <label>
            Token <input
              ref={field}
              name="token"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={failed || undefined}
              aria-describedby={failed ? "login-error" : undefined}
              onInput={() => setFailed(false)}
            />
          </label>
        </p>
        <button type="submit" className="action" disabled={busy}>
          Log in
        </button>
        {failed && (
          <p id="login-error" role="alert">
            Wrong token
          </p>
        )}
      </form>
    </>
  );
}
