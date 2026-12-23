# Deploy the API to your server

This follows https://github.com/dev-en-m/deployment-kit. The website `devendram.com` stays where it is. Only the API runs on your server, at `api.devendram.com`. Run these steps one time. After that, a push to `main` deploys.

1. Pick a free port on the server. `docker-compose.server.yml` uses 3010. Check your port register first.
2. Create the database on the server:

   ```bash
   docker exec -it postgres psql -U postgres -c "CREATE USER gems WITH PASSWORD 'change-me';"
   docker exec -it postgres psql -U postgres -c "CREATE DATABASE gems OWNER gems;"
   ```

3. Create the app folder. The folder name must be the repo name, `devendram`:

   ```bash
   mkdir -p /srv/apps/devendram && cd /srv/apps/devendram
   ```

   Copy `deploy/docker-compose.server.yml` there as `docker-compose.yml`. Create `.env`:

   ```
   IMAGE_TAG=latest
   DATABASE_URL=postgres://gems:change-me@postgres:5432/gems
   API_TOKEN=<output of: openssl rand -hex 32>
   CORS_ORIGINS=https://devendram.com
   SITE_URL=https://devendram.com
   RESEND_API_KEY=<sending-only key for mail.devendram.com>
   ```

   `SITE_URL` is optional. The share page uses it in its preview tags. In production the owner cookie gets the domain of `SITE_URL` (`.devendram.com`). Set `COOKIE_DOMAIN` to change it.

4. Create a DNS A record for `api.devendram.com` that points to the server. Then, as the `ubuntu` user, run `sudo add-site api.devendram.com 3010 you@email.com`.
5. Add the repo secrets `SERVER_HOST` and `SERVER_SSH_KEY`.
6. Merge to `main`. Watch the Actions tab. Then open `https://api.devendram.com/health`.
7. Put the same `API_TOKEN` in the extension Options and on the site login page.

The table `bookmarks` is created when the service starts. No migration step is needed.

## API

| Method and path | Auth | What it does |
|---|---|---|
| `GET /api/bookmarks` | none for public items, Bearer token for all | List items, newest first. A wrong token gives 401. |
| `POST /api/bookmarks` | Bearer token | Save `{ url, title, source, created_at }`. `source` is `chrome` or `x`. `created_at` is optional. |
| `POST /api/bookmarks/import` | Bearer token | Save up to 500 items in `{ items: [...] }`. Answers `{ saved, skipped }`. A link that exists keeps its oldest date. |
| `PATCH /api/bookmarks/:id` | Bearer token | Set `{ is_public }`. |
| `DELETE /api/bookmarks/:id` | Bearer token | Remove an item. |
| `POST /api/bookmarks/:id/share` | Bearer token | Make a share link: `{ share_id, share_expires_at }`. The link lasts 7 days. An active link is returned again. |
| `DELETE /api/bookmarks/:id/share` | Bearer token | Stop sharing. |
| `POST /api/books/readers` | none | Ask for a book with `{ email, book }`. Sends an email with a confirmation link. |
| `POST /api/books/readers/confirm` | none | Confirm with `{ token }`. Answers `{ book }`. The link lasts 24 hours. |
| `GET /api/books/readers` | Bearer token | CSV file of the confirmed readers. |
| `GET /share/:hash` | none | HTML page for one shared item. Answers 404 for an unknown or expired link. Vercel sends `devendram.com/gems/:hash` here. |
| `GET /api/essays` | Bearer token | List all essays, drafts too, without the text. |
| `GET /api/essays/:id` | Bearer token | One essay with its text. |
| `POST /api/essays` | Bearer token | Make a draft from `{ title, body, slug }`. Only `title` is required. The slug comes from the title if you give none. |
| `PATCH /api/essays/:id` | Bearer token | Change `title`, `body`, or `slug`. A slug that is taken answers 409. |
| `DELETE /api/essays/:id` | Bearer token | Delete an essay. |
| `POST /api/essays/:id/publish` | Bearer token | Publish. The essay needs text. The first publish sets the date. |
| `DELETE /api/essays/:id/publish` | Bearer token | Unpublish. The essay becomes a draft and loses its date. |
| `POST /api/session` | Bearer token | Set the `gems_owner` cookie (HttpOnly, 30 days, shared by `devendram.com` and `api.devendram.com`). The value is a keyed hash, not the token. With this cookie the pages `/essays` and `/essays/:slug` also show drafts. The cookie opens no JSON endpoint. |
| `DELETE /api/session` | none | Clear the cookie. |
| `GET /essays` | none | HTML list of published essays, newest first, with month and year. With the owner cookie it also lists drafts, marked Draft. |
| `GET /essays/:slug` | none | HTML page for one published essay. Plain text, links are made clickable. With the owner cookie a draft opens too, with `noindex`. |
| `GET /essays/feed.xml` | none | RSS feed of the 50 newest essays. |
| `GET /health` | none | Health check. |
