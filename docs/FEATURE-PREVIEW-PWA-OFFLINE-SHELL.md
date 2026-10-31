# Feature preview — installable PWA shell and offline fallback

## Why this change

The app is currently a responsive web app, but the checklist calls for a Progressive Web App that can be installed on compatible phones and still open when connectivity drops. A service worker must not accidentally cache private chats, account responses, or API data while delivering that benefit.

## Before

- `index.html` had no web-app manifest link.
- There was no app manifest/icon pair or service worker.
- A network outage could prevent navigation from opening the app shell.

## Implemented

- Added `public/manifest.webmanifest` with the Zakaria AI identity, UK English locale, standalone display, root scope and app icon.
- Added a simple vector app mark at `public/icons/zakaria-mark.svg`.
- Added `public/sw.js` to cache only the static app shell and allowlisted static assets, and to fall back to cached `index.html` for offline navigation.
- The service worker ignores non-GET requests, cross-origin requests and API/auth/Supabase function paths. It does not cache chat or account responses.
- Added production-only service-worker registration; registration failure is non-fatal.
- Removed generic Bolt placeholder social preview image metadata from `index.html`.
- Added 15 dependency-free source regression checks.

## After preview

On a compatible browser, the production build can be offered for installation and a previously loaded app shell can open offline. The offline shell does **not** mean the AI, live prayer timetable, audio stream, announcements, or account backend work without connectivity. Those features must show an explicit offline state and must not invent live information.

## Verification and limits

- `node scripts/smoke-pwa-offline.mjs`: 15/15 checks passed.
- The source-level test verifies configuration and safety boundaries; it is not a browser installation/offline test.
- Full build and browser testing remain blocked until dependencies can be restored in a network-enabled environment.
