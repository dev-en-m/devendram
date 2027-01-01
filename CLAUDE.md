# CLAUDE.md

Personal brand and writing site (https://devendram.com/). Built with Next.js (App Router, JavaScript) as a static export. Package manager: bun.

## Design rules

- Minimal and zen. No hero, no images, no call-to-action buttons. One exception: the Books page shows a small cover for each book.
- Design source: the "devendram.com dm" claude.ai artifact (Serif Notes). Left sidebar with a green DM monogram and the menu, uppercase site name, serif text.
- Fonts: Inter for the interface and PT Serif for the text, loaded with `next/font/google`. Colors are CSS variables in `app/globals.css`, with a dark theme.
- Keep every existing URL: `/`, `/work.html`, `/gems.html`, `/things.html`, `/skills.html`, `/books.html`. The archive page was removed on purpose. `vercel.json` redirects `/archive.html` to `/work.html` (301).
- Removed on purpose: grass footer, wind cursor, bug game, terminal.

## Commands

- `bun run dev`: dev server.
- `bun run build`: static export to `out/`.
- `bun test`: unit tests with coverage (`lib/`, `app/gems/days.js`).
- `bun run test:smoke`: Playwright smoke tests (separate `smoke` project). They build the site and serve `out/` on port 4173.

## Gems saved list

- The Gems page fetches saved bookmarks from the API (`api/`, deployed on the user's server at `https://api.devendram.com`). Set `NEXT_PUBLIC_API_URL` at build time to change it.
- Visitors see public items only. The owner logs in at `/login.html` with `API_TOKEN`. The token stays in `localStorage`.
- The landing page shows a Today section: only gems saved on the current India day (public for visitors, plus private when logged in).
- When logged in, the Gems page shows a filter (All, Chrome, X) by `source`. Visitors do not see it.
- When logged in, each gem on the Gems page has Share (7 day link `/gems/<hash>`, copied to the clipboard), Copy link, and Stop sharing. The page for a link is made by the API and proxied by Vercel.
- Playwright tests mock the API at `http://api.test`.

## Essays

- Essays are plain text (no images, no Markdown), shown with month and year. The API stores them and builds the public pages `/essays`, `/essays/<slug>`, and `/essays/feed.xml`. Vercel proxies those paths to the API.
- The owner writes at `/write.html` after logging in. The page shows only a log in link to visitors. The header menu has no Essays link, on purpose. The footer has an Essays link on every page, so crawlers can find `/essays`. When the owner is logged in, the header shows a Write link instead. Login also asks the API for the `gems_owner` cookie (`POST /api/session`), so the API-made pages `/essays` and `/essays/<slug>` show drafts to the owner only.

## Books

- `/books.html` lists the free PDF books. A cover opens a modal (`<dialog>`) that asks for the email of the reader. The header menu links to the page. The home page lists the three newest books.
- The owner publishes books on `/upload.html`. The repo has no book files and no list of books.
- The build reads the list from `GET /api/books`, and the browser reads it again (`app/books/useBooks.js`), so a new book shows without a deploy.
- The form asks the API to email a link (`POST /api/books/readers`). The link opens `/books/confirm.html#<token>`. The reader selects "Confirm and download", the API confirms the reader, and the PDF starts.
- The confirm page sends nothing before the reader selects the button, because some email scanners open links.
- Only a confirmed reader gets the PDF. A reader can still give the file to other people. The first two books are also in the public git history.

## Skills

- `/skills.html` lists the Claude skills that visitors can download. The home page links to it. The header menu has no Skills link, on purpose.
- To add a skill, put the `.skill` file in `public/skills/` and add one entry to `app/skills/page.js`. The file is a zip archive with one `<name>/SKILL.md`.
- The files are public. Remove private tools, such as the `devendram_gems` board, before you add a file. `tests/skills.spec.js` checks this.

## Board

- `/board.html` is an owner-only kanban board with four columns: Ideas, To do, Doing, Done. Visitors see only a log in link. The page asks search engines to skip it.
- The API stores the cards in the `board_cards` table (`api/src/board.js`, `api/src/board-routes.js`). Endpoints: `GET/POST /api/board`, `PATCH/DELETE /api/board/:id`, `PATCH /api/board/:id/move` with `col` and `index`. All need the bearer token.
- The header shows a Board link to the owner only, next to Write.
- A drag and drop move works with a mouse. The edit panel has buttons for touch and keyboard.

## Books in the API

- The `books` table keeps the text, the PDF, and the cover of each book, so a new book needs no pull request. The code is in `api/src/books.js` and `api/src/book-routes.js`.
- A book starts as a draft. It needs a PDF (15 MB or less), a JPEG cover (300 KB or less), and a summary before the owner can publish it. The slug does not change after the book is made.
- `GET /api/books/pdf?token=` gives the PDF only to a confirmed reader, and only for a published book. The API reads the file in parts of 1 MB, because the container has 256 MB of memory.

## Upload page

- `/upload.html` is an owner-only page to add, change, publish, and delete books. Visitors see only a log in link. The header shows an Upload link to the owner only, next to Board.
- The owner selects a PDF. The browser reads the title and the page count, and makes the cover from the first page (`app/upload/pdf.js`, with `pdfjs-dist`). The library loads only when the owner selects a file.

## Book readers

- A reader asks for a book, gets an email with a link, and confirms. The code is in `api/src/book-readers.js`, `api/src/book-email.js`, and `api/src/book-reader-routes.js`.
- `POST /api/books/readers` with `email` and `book` is public. It checks that the domain has mail servers, saves the reader as not confirmed, and sends one email through Resend. It answers 204, 400 (bad address), 404 (book not published), 429 (limit), or 502 (email not sent).
- `POST /api/books/readers/confirm` with `token` is public. It sets `confirmed_at` and gives the `book`. The token is signed with `API_TOKEN` and works for 24 hours. A new `API_TOKEN` stops all open links.
- Limits (`LIMITS`): 100 emails in 24 hours (the free Resend plan), 3 for each address in 24 hours, and 10 requests for each visitor in one hour. The visitor count stays in memory only.
- The API removes readers who do not confirm in 7 days.
- The sender is `books@mail.devendram.com`. The server needs `RESEND_API_KEY`, a sending-only key for that domain.
- `GET /api/books/readers` needs the bearer token and gives a CSV file of the confirmed readers: `curl -H "Authorization: Bearer <API_TOKEN>" https://api.devendram.com/api/books/readers -o book-readers.csv`.

## MCP server

- The API serves a remote MCP server (Streamable HTTP, stateless) at `https://api.devendram.com/mcp/<API_TOKEN>`. It has tools for essays, gems, and the board (`api/src/mcp.js`). The board tools are `list_cards`, `add_card`, `add_cards` (up to 50, all or nothing), `update_card`, `move_card`, and `delete_card`.
- claude.ai custom connectors cannot send a bearer header, so the key is in the URL path. `/mcp` with `Authorization: Bearer <API_TOKEN>` also works.
- Add it in claude.ai: Settings, Connectors, Add custom connector, and paste the URL.

## Mobile app

- `mobile/` is an Android app for the owner only (Expo SDK 58, Expo Router, JavaScript, bun). It has no visitor mode.
- Screens: Login (API token), Gems, Essays, Books, Board, Essay, Write. Gems, Essays, Books, and Board are buttons in the bottom bar (`mobile/src/app/(tabs)/_layout.js`).
- The design follows the site: the same colors, Inter and PT Serif, the DM monogram, and the uppercase site name (`mobile/src/theme.js`). `mobile/tests/theme.test.js` compares the colors with `app/globals.css`, so change both together.
- The Books screen shows, edits, publishes, and deletes books. "Add a book" opens `/upload.html` in the browser, because a PDF picker is a native module and needs a new APK.
- The app calls the REST API with `Authorization: Bearer <API_TOKEN>`. It does not use the `/api/session` cookie. The token goes in `expo-secure-store`.
- Install packages with `bunx expo install`, so versions match the SDK.
- `cd mobile && bun run test`: Jest unit tests with a 100% coverage threshold.
- `cd mobile && bun run test:smoke`: Maestro flows in `mobile/maestro/`. They need the Maestro CLI and a running Android emulator.
- The Maestro login flow needs the env var `API_TOKEN`: `maestro test -e API_TOKEN=<token> maestro/login.yaml`.
- `render` from `@testing-library/react-native` is async. Use `await render(...)`.

## Security headers

- The site is hosted on Vercel. `vercel.json` sets the rewrites to the API and the security headers. `tests/vercel.spec.js` and `tests/csp.spec.js` check it.
- `vercel.json` sets a Content-Security-Policy. `connect-src` and `img-src` allow only the site and `https://api.devendram.com`. Change it if the API host changes or a new third-party script is added.
- `tests/csp.spec.js` applies the same policy in Playwright and checks for violations.

## Analytics

- The site uses Vercel Web Analytics and Speed Insights with plain script tags in `app/layout.js`, in production builds only. There is no npm package.
- `public/analytics.js` must load before the two `/_vercel/` scripts. It removes the query and the hash from each URL, because the hash of `/books/confirm.html` holds a reader token. It also drops the visits of the logged in owner.
- The `/_vercel/` files exist only on Vercel. They return 404 on a local server.
- Do not add the scripts to `/gems/<hash>`, because the path is a private share link.

## Git workflow

- Never push directly to `main`. All work targets the `develop` branch.
- One pull request per vertical slice: a single self-contained change (one feature, fix, or page update) end to end. Do not bundle unrelated changes into one PR.
- For each slice: branch off `develop`, commit, push the branch, and open a PR with `develop` as the base.
- If a task spans several slices, split it into separate branches and PRs, one per slice.

## Shared logic

- `shared/` holds pure logic used by both the site and the mobile app (days, essays, share, filter). Unit tests are in `tests/unit`. Metro reads it through `watchFolders` in `mobile/metro.config.js`.
