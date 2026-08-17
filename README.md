# Barakah — Daily Routine & Prayer Tracker

A modern, fully responsive habit and prayer tracking dashboard built with
plain **HTML5, CSS3 and vanilla JavaScript**. No frameworks, no backend, no
database — everything runs in the browser and saves to `localStorage`.

## Features

- **5 Waqt Namaz tracker** — Fajr, Zuhr, Asr, Maghrib, Isha with tappable
  cards, prayer-specific icons and a completed visual state.
- **Daily Routine checklist** — 7 default habits (Wake up on time, Workout,
  Study/Coding, Cybersecurity Practice, Reading, Drink water, Sleep on time)
  plus full **add / edit / delete** support with an emoji icon picker.
- **Dashboard** — today's date, a circular + linear progress indicator,
  completed/total fraction, current streak, best streak and prayers-completed
  count.
- **Weekly Tracker** — Monday–Sunday bar chart of daily completion %, with
  the current day highlighted.
- **Statistics panel** — today's completion, weekly average, best streak,
  total habits completed all-time, and prayer completion rate.
- **Streak system** — a day counts toward the streak only when *every*
  activity and *every* prayer for that day is checked. Missing a day resets
  the current streak; the best streak and total completed days are always
  preserved.
- **Dark / light mode** with a persisted preference and a system-theme
  default on first visit.
- **Reset Today** button to quickly clear just today's checkmarks (with a
  confirmation prompt) without touching your history.
- Fully responsive: single-column, touch-friendly layout on phones; an
  efficient multi-column dashboard grid on tablets and desktops.

## Feels like a real mobile app

- **Installable (PWA):** open the multi-file version on Chrome/Edge (Android) or
  "Add to Home Screen" on iOS Safari, and Barakah installs with its own icon,
  its own name, and opens **without any browser address bar** — full-screen,
  just like a native app.
- **Works offline:** a small service worker (`sw.js`) caches the app shell on
  first visit, so it opens instantly even with no signal — your data was
  already local via `localStorage` anyway.
- **In-app install button:** on supported browsers, a download-arrow icon
  appears in the top-right corner — tap it to install without hunting through
  browser menus.
- **Notch/status-bar safe:** layout respects `env(safe-area-inset-*)` so
  content never sits under the status bar or home indicator on notched
  phones.
- **Themed status bar:** the browser/OS chrome tints to the app's emerald
  color (`#1B4B43`) instead of default white/black.

> Note: the single-file `routine-tracker.html` embeds the manifest and icons
> as data URIs for portability, but **cannot include a service worker**
> (browsers require an actual `sw.js` file to register one). For the full
> installable + offline experience, use the `routine-tracker/` folder.

## Getting started

No build step, no installation required to just use it. Open the file:

```
routine-tracker/index.html
```

directly in any modern browser (Chrome, Safari, Firefox, Edge). Works on
Android, iPhone, iPad, laptops and desktops alike. To get the full app-like
install experience, serve the folder over `http(s)://` (e.g. GitHub Pages,
Netlify, or `python3 -m http.server`) — service workers don't register over
`file://`.

## Project structure

```
routine-tracker/
├── index.html            → App structure & icon symbol library
├── style.css             → Theming (light/dark), layout, responsive rules
├── script.js             → State management, rendering, streak logic, PWA install
├── manifest.json         → Web App Manifest (installable app metadata)
├── sw.js                 → Service worker (offline app-shell caching)
├── favicon-16.png        → Browser tab icon
├── favicon-32.png        → Browser tab icon
├── icon-192.png          → App icon (Android home screen / manifest)
├── icon-512.png          → App icon (Android splash / manifest)
├── apple-touch-icon.png  → App icon (iOS home screen)
└── README.md             → This file
```

## How data is stored

Everything lives under a single `localStorage` key,
`barakah_routine_tracker_v1`, structured like this:

```js
{
  "theme": "light" | "dark",
  "activities": [
    { "id": "a_xxxxx", "name": "Workout / Exercise", "icon": "🏋️" }
  ],
  "days": {
    "2026-08-16": {
      "activities": { "a_xxxxx": true, "a_yyyyy": false },
      "prayers":    { "Fajr": true, "Zuhr": true, "Asr": false, "Maghrib": false, "Isha": false }
    }
  }
}
```

- A new day entry is created automatically the first time you open the app
  that day (or interact with it), so nothing is lost across midnight.
- Deleting a custom activity removes it from today's checklist and future
  stats; historical days keep their own recorded data.
- Editing an activity's name/icon updates it everywhere immediately.
- All reads/writes are wrapped defensively — if `localStorage` is unavailable
  or corrupted, the app falls back to sensible in-memory defaults instead of
  crashing.

## Streak logic (in detail)

A day is **complete** when the number of checked items (all custom
activities + all 5 prayers) equals the total possible for that day.

- **Current streak** walks backward from today. If today isn't finished yet,
  it starts counting from yesterday instead (so an in-progress day never
  prematurely breaks your streak).
- **Best streak** is the longest run of consecutive complete days found
  anywhere in your history.
- **Total completed days** is a simple count of all fully-complete days
  ever recorded.

## Customizing

- **Add an activity:** tap "Add Activity", type a name, pick an icon, save.
- **Edit an activity:** tap the pencil icon on any activity row.
- **Delete an activity:** tap the trash icon on a row, or the delete button
  inside the edit modal (both ask for confirmation).
- **Change theme:** tap the sun/moon icon in the top-right corner.
- **Reset today:** tap the circular reset icon in the top-right corner to
  clear today's checkmarks only.

## Browser support

Built with standard, widely-supported CSS (Grid, custom properties) and ES6
JavaScript. Works in all current versions of Chrome, Safari, Firefox and
Edge on both mobile and desktop.
