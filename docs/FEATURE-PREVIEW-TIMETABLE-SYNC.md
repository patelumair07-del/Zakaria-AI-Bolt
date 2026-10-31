# Feature preview: live-safe Jama'at timetable synchronization

## Current behaviour

`src/features/dashboard/timetable-sync.ts` is a fail-closed synchronization controller. It only requests a configured HTTPS endpoint, rejects redirects, omits credentials, avoids HTTP caching, and applies a four-second request timeout. Incoming data is validated by `validateJamaatData` before it can reach the dashboard.

A timetable is shown only when all six congregation-time fields are valid, the service date matches the current date in `Europe/London`, and the source/fetch timestamps pass freshness checks. If the request fails, the controller may use a previously validated local cache only when that cached record is still valid for today. Otherwise it reports that times are unavailable. It deliberately does **not** invent emergency prayer times.

The cache is a convenience, not an authority: browser storage can be edited by the device owner, cleared, or unavailable. Do not treat a cache record as proof that the mosque has independently re-confirmed the timetable. The UI should continue to label it as a previously verified offline cache.

## Endpoint contract

The configured `VITE_ZAKARIA_TIMETABLE_API` endpoint must return JSON with this shape:

- `serviceDate`: `YYYY-MM-DD`, the timetable's local UK service date.
- `sourceLabel`: a short human-readable name for the approved source.
- `verifiedAt`: ISO timestamp indicating when the timetable was verified by an authorised source/editor.
- `fetchedAt`: ISO timestamp for the source record's retrieval/update time.
- `fajr`, `zuhr`, `asr`, `maghrib`, `isha`, `jumuah`: 24-hour `HH:MM` congregation times.

Example values used by automated tests are fixtures only; they are not Zakaria Masjid prayer times. Never publish a source endpoint or set the environment variable until the mosque's official timetable source and its permission/format have been confirmed.

## Verification added

The dependency-free synchronization smoke suite covers: valid live data, caching of accepted data, network-loss recovery from a same-day cache, rejection of previous-day and corrupted cache entries, invalid network time, wrong-day data, server errors, missing configuration, and rejection of non-HTTPS endpoints.

## Still required before release

- Confirm the official timetable data source and obtain permission for its use.
- Verify the endpoint in a deployed environment, including CORS, timeout, service-date rollover and UK daylight-saving transitions.
- Complete `npm run typecheck`, `npm run build`, Vitest, browser and real-device checks after dependencies are installed.
- Review whether displaying a locally cached timetable is appropriate for congregants if the mosque changes times during the day. A short cache lifetime does not replace official confirmation.

## v72 cache trust warning

The v2 cache binds a stored snapshot to the exact currently configured timetable endpoint. It rejects an older v1 cache or snapshots from another configured endpoint, a different UK date, or mismatched timestamps. A local browser cache is **not cryptographically authenticated**; its contents can be edited by anyone with access to the device. The UI labels it as a snapshot, never independent mosque verification. An HTTPS sourceLabel or metadata timestamp is not proof that the mosque approved the timetable.
