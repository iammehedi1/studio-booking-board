# Release notes

## v1.1.0 - 2026-12-16

- Tested commit: `204e82b`. The commit that adds this file changes only this file; CI runs on it as well and the release tag points at it.
- CI run: https://github.com/iammehedi1/studio-booking-board/actions/runs/49791265278 (test: success, pages: success)
- Pages: https://iammehedi1.github.io/studio-booking-board/ (deployed from GitHub Actions; previously the legacy branch build)

### Checks run locally (macOS, Node 23)

- `npm run coverage`: 16 tests pass; line coverage project.mjs 88.24%, ui.mjs 95.00%.
- `npm run sample`: regenerates the files under `docs/sample-*`.
- Playwright Chromium against `npm start` (127.0.0.1:11704) at 1440x900 and 390x844: no console errors, no horizontal scroll, no interactive target under 44px, no text under WCAG AA contrast (computed per element), visible focus on every tab stop, and a scripted flow: click a free Room A 12:00 slot (focus moves to the form, start time filled), 7 people in Room B refused inline, book in Room A, cancel BK-001, reload persists, CSV download named studio-2026-10-15.csv, reset.
- `impeccable detect` on the local page: clean.

### Checks run in CI (ubuntu-latest, Node 22)

- `npm run coverage`
- `npm run sample && git diff --exit-code docs/`
- Pages artifact contains only the app files (tests, scripts and docs are not published; `project.test.mjs` returns 404).

### Published URL verification

- `curl` 200 for the page, CSS, modules and fonts.
- The same Playwright checks and scripted flow against the published URL: all passed.
- `impeccable detect https://iammehedi1.github.io/studio-booking-board/`: clean.

### Not covered

- Browsers other than Chromium; no screen reader run (names and roles checked through the DOM only).
