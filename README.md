# studio-booking-board

Studio Roster: a browser-only room calendar for a two-room photo studio. Pick a free slot on the day grid or type a time, and the booking is checked for overlaps, opening hours, the 15-minute grid and room capacity before it is saved. All data is synthetic.

[![CI](https://github.com/iammehedi1/studio-booking-board/actions/workflows/ci.yml/badge.svg)](https://github.com/iammehedi1/studio-booking-board/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/iammehedi1/studio-booking-board)](https://github.com/iammehedi1/studio-booking-board/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Live demo:** https://iammehedi1.github.io/studio-booking-board/

![Two-room day calendar with five bookings, and the booking form refusing a 7-person session in the 5-person room](docs/screenshot.webp)

## Why it exists

Shared-room calendars break on a handful of rules: two sessions overlapping in the same room, a session that runs past closing, a start time that does not fit the grid the calendar draws, a crew too large for the room, or a booking moved onto its own old slot and wrongly rejected. This demo keeps those rules in one tested module that the page runs unchanged.

## Quick start

```sh
git clone https://github.com/iammehedi1/studio-booking-board.git
cd studio-booking-board
npm test          # 20 tests, no dependencies to install
npm start         # serves on http://127.0.0.1:11704
```

Node 22+ for the tests, Python 3 for the static server. "Today" is fixed at 2026-10-15 so the past-date rule gives the same answer every day.

## Example output

`npm run sample` replays a fixed session through `project.mjs` and writes [`docs/sample-session.txt`](docs/sample-session.txt) and [`docs/sample-schedule.csv`](docs/sample-schedule.csv). CI regenerates both and fails on any difference.

```text
error book   {"room":"b","start":"11:00","duration":60}   This room is already booked during that time.
error book   {"room":"b","start":"11:45","people":7}      Room B holds 5 people; this session has 7.
error book   {"room":"a","start":"18:30","duration":60}   Choose a slot between 08:00 and 19:00.
error book   {"room":"a","start":"13:05","duration":30}   Start time and duration must be in 15-minute steps.
error book   {"day":"2026-10-14",...}                     Bookings cannot start before today (2026-10-15).
ok    cancel {"id":"BK-001"}                              BK-001 canceled and its time released.
ok    book   {"id":"BK-002","room":"b","start":"13:00"}   BK-002 rescheduled.

Booking Room    Session            People Date       Start End   Timezone   State
BK-001  Room A  Ceramics lookbook  4      2026-10-15 09:00 10:00 Asia/Dhaka Canceled
BK-005  Room A  Video interview    3      2026-10-15 10:00 11:45 Asia/Dhaka Booked
BK-004  Room A  Team portraits     7      2026-10-15 11:45 12:45 Asia/Dhaka Booked
```

(Trimmed; the full transcript is in `docs/sample-session.txt`.)

## How it works

```mermaid
flowchart LR
  G[Day grid: free 30-min slot buttons] -->|slot| D[draft start + room]
  F[Booking form] -->|book / move| V{validate}
  D --> F
  V -->|date, 15-min grid, 08:00-19:00, capacity| O{overlap with live bookings<br/>same room + day, excluding itself}
  O -- none --> S[(bookings in localStorage)]
  O -- overlap --> E[inline error + status message]
  S --> G
  S --> A[Day agenda + CSV]
```

- `project.mjs` holds the rules; the page (`app.mjs`), the tests and `scripts/sample.mjs` import it.
- **Half-open intervals.** A booking occupies `[start, start + duration)`, so 09:00-10:00 and 10:00-11:00 touch without overlapping.
- **Moves exclude themselves.** Rescheduling checks every other live booking, so shifting a session by 30 minutes into part of its own old slot is allowed.
- **Cancel releases time.** Canceled bookings stay in the agenda and CSV but no longer block the slot.
- **Validate, then mutate**, and the page commits each action to a `structuredClone` only on success.
- **Saved data is checked.** On load, a stored state is used only if it has the shape the view expects; anything else falls back to the example data with a notice. State saved by 1.0.0 (bookings without people counts) still loads.

## Business rules

| Rule | Behaviour | Test |
|---|---|---|
| Overlap | No two live bookings share any minute in the same room and day; touching ends are fine | `every kind of overlap is caught...`, property test |
| Hours | 08:00 start at the earliest, 19:00 end at the latest | `reschedule cannot overlap or extend past closing` |
| Grid | Start and duration in 15-minute steps (the calendar draws 15-minute rows) | `room capacity, 15-minute grid and past dates...` |
| Capacity | Room A 8 people, Room B 5 | same |
| Dates | Real calendar dates only; nothing before today | same |
| Move / cancel | Moves keep the id and ignore their own slot; canceled bookings cannot be moved or canceled again | `moving a booking ignores its own old slot...` |
| Property | 300 seeded random sessions of books, moves and cancels across two days: no overlap, all inside hours and capacity, failed actions change nothing | `property: 300 random sessions...` |

## Tests and compatibility

| Check | Where | Version |
|---|---|---|
| `npm run coverage` (node:test, 20 tests incl. shared `ui.mjs` parser, CSV and saved-state tests) | local and CI | Node 22 (CI), Node 24 (local) |
| `npm run sample` + `git diff --exit-code docs/` | CI | Node 22 |
| Browser: 1440x900 and 390x844, tab order, focus ring, 44px targets, contrast, slot-to-booking flow | local and published Pages URL | Playwright Chromium |
| `impeccable detect` design lint | local and published Pages URL | |

## Compared with real tools

Calendly, Cal.com, Skedda or Google Calendar resource rooms handle accounts, invitations, recurring bookings, time zones, payments and reminders. This demo has none of those. It shows the conflict and capacity rules of a room calendar in one readable, tested file.

## Limits

- One day view at a time, two rooms, one browser (`localStorage`); nothing is reserved anywhere.
- The time zone is a label (`Asia/Dhaka`) on the CSV; times are not converted.
- No buffers between sessions, no recurring bookings.
- Bookings shorter than 30 minutes draw shorter than a 44px target on the calendar; they stay reachable from the agenda's Move and Cancel buttons.

## Related demos

- [repair-workshop-desk](https://github.com/iammehedi1/repair-workshop-desk): a repair tag moving through intake, diagnosis and pickup.
- [dispatch-handoff-board](https://github.com/iammehedi1/dispatch-handoff-board): loading runs with capacity limits and manifests.
- [quote-to-invoice-desk](https://github.com/iammehedi1/quote-to-invoice-desk): quotes that become invoices with exact tax and payment math.

## License

MIT. Fonts are under the SIL Open Font License; see `fonts/`.
