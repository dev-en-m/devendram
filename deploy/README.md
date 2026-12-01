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
   ```

   `SITE_URL` is optional. The share page uses it in its preview tags.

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
| `GET /share/:hash` | none | HTML page for one shared item. Answers 404 for an unknown or expired link. Netlify sends `devendram.com/gems/:hash` here. |
| `GET /health` | none | Health check. |
