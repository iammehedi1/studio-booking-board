# Changelog

## 1.1.1 - 2026-12-17

- Escape the people count and the edited booking id in `project.view`. Both were interpolated into the agenda/heading unescaped, so a saved state written outside the page could inject markup; session names were already escaped.
- Only load a saved state that matches the shape the view expects. An unreadable or malformed payload now shows the example data with a notice instead of failing on the first render; state saved by 1.0.0 (no people counts) still loads.
- Tests: 16 to 20 (two view-escaping tests, two saved-state tests in `app.test.mjs`).

## 1.1.0 - 2026-12-16

- Room capacity: each booking records the number of people and is refused if the room is too small; shown in the agenda and CSV.
- Start time and duration must sit on the 15-minute grid the calendar draws; bookings before today are refused.
- Errors appear next to the form that caused them; single-field forms also get `aria-invalid`.
- Calendar slots are 44px tall with 12.8px labels (were 30px and 10.9px); booking pad stays in view while scrolling the day; synthetic-data note and "Reset demo data".
- Tests: 2 to 16, including an overlap table, move/cancel rules, a seeded 300-session property test and shared `ui.mjs` tests.
- `scripts/sample.mjs` writes `docs/sample-session.txt` and `docs/sample-schedule.csv`; CI fails if they drift.
- CI: one workflow with cancel-in-progress; Pages deployed from Actions with only the app files; artifact named per run attempt. MIT LICENSE added.

## 1.0.0 - 2026-12-09

- First public version: two-room day calendar, slot picking, overlap and hours checks, move and cancel, schedule CSV.
