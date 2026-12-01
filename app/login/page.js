"use client";

import { useState } from "react";
import { listBookmarks, setToken } from "../../lib/api.js";
import { safeNext } from "../../lib/next.js";

export default function Login() {
  const [failed, setFailed] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const token = new FormData(event.currentTarget).get("token");
    try {
      await listBookmarks(token);
      setToken(token);
      window.location.assign(safeNext(window.location.search));
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <h1>Log in</h1>
      <form onSubmit={submit}>
        <p>
          <label>
            Token <input name="token" type="password" autoComplete="current-password" required />
          </label>
        </p>
        <button type="submit">Log in</button>
        {failed && <p role="alert">Wrong token</p>}
      </form>
    </>
  );
}
