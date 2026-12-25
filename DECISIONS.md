# Decisions

- Phone layout (step 4): the design phone boards show the desktop pages in a 390px frame. They use the layout below 760px: monogram, menu row, site name, text. The separate 56px `PhoneTopBar` component is not used by any page, so I did not build it.
- The current page dot is hidden on phone. The current page shows in green only.
- Step 3: `public/resume.pdf` is a placeholder. Replace it with the real file.
- Write and Board stay owner-only in the menu, as `CLAUDE.md` says. The design shows them to everyone.
- Things (step 6): the design shows a compact list with a title link and a date, newest first. I removed the descriptions, tags and extra links from the page. Loop links to GitHub only. The old text stays in git history.
- Work (step 6): the design has placeholder bullets and lacks three entries. I kept the real text and all entries, and used only the design layout.
- Board (step 9): the board now uses the standard page shell (side menu, 824px main column), as the design shows. Cards have no fixed height. The old test that required equal card heights was replaced by a test that a long link stays inside its card. The drag test drops at y 40 because cards are now shorter.
- API pages (step 10): the pages use the same colors, sizes and layout as the site, with the font stacks Inter and PT Serif. They do not load web fonts, because the share page CSP (`default-src 'none'`) and the site CSP (`font-src 'self'`) block them. Visitors see Inter and PT Serif only if installed, otherwise the system sans and Georgia. `netlify.toml` did not change.
- Final checks (step 12): Lighthouse on Home, Work, Things and Gems scores 100 for performance, accessibility and SEO. Best practices scores 77 on Home and Gems and 96 on Work and Things. The failures come from the local test setup: a fake `http://api.test` API host and a static server without the Netlify rewrites. They are not site faults.
- The monogram now uses `--mark` and `--on-mark`: white on #15803d in light, dark text on #4ade80 in dark. The old colors had contrast of 3.3 and 2.3.
- Step 11 (mobile app) is not done. It was optional and not confirmed.
