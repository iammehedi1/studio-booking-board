# Studio Roster

A daily room schedule and booking dispatcher for a fictional photography studio. Room calendar boundaries are inclusive at the start, exclusive at the end. The schedule uses studio-local Asia/Dhaka times and persists in the current browser.

Prepared for GitHub Pages. Use the local run instructions below to try the demo.

On the sample day, book Room A at 10:00 for 60 minutes. Try booking it again at the same time, cancel the first booking and reuse its slot. Move a session and download the selected day's CSV.

Run `npm test` and `npm start` with Python 3 at `http://localhost:8000`. The booking rules check same-room conflicts and the 08:00–19:00 opening window.
