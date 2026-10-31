# Zakaria AI v75 — project progress and evidence

Date: 28 October 2026.

**Targets:** 100% implementation; 100% independently validated production readiness. Neither target has yet been achieved.

| Scope | v74 source estimate | v75 source estimate | Evidence |
| --- | ---: | ---: | --- |
| Implementation | 76.6% | **78.0%** | Reproducible code and mocked tests for a public timetable Edge Function, safe optional Jumu'ah representation, URL provenance and rate-limit-friendly upstream coalescing |
| Production launch readiness | 49.0% | **49.0%** | Unchanged: no complete React build, deployment, Supabase migrations, real public timetable check or independent religious approval |
| Dependency-free automated assertions | 10,001,571 across 79 suites | **10,001,621 across 81 suites** | `npm run verify:offline` |
| Complete React browser test | unverified | **unverified** | npm cache lacks production dependencies; no compiled browser smoke was run |

The figures are planning estimates, not measurements by a formal auditor. The additional 50 checks comprise **39 new endpoint/conversion tests + 11 upstream cache/backoff tests**. The larger count still includes 9 million repeated numeric Qur'an boundary cases and 900,000 generated citation URL checks; it does **not** mean ten million unique religious facts or live queries have been checked.

## What changed in source

1. Added `supabase/functions/zakaria-timetable/index.ts`, a public read-only GET Edge Function for source-restricted, date-matched daily congregation times. It does not handle private data or secrets. It returns HTTP 503 rather than guessing when the public source is stale, malformed or unavailable. CORS and no-store headers included.
2. Added a retrieval helper to the existing allowlisted official-source parser. Upstream fetches block untrusted redirects, impose HTML size/time limits and omit cookies; two separately allowlisted sites are tried.
3. Converted accepted five-prayer timetables into `HH:MM` London wall times, distinguishing beginning times from congregation (Iqamah/Jamaat) times.
4. Changed `JamaatTimes.jumuah` from mandatory `string` to `string | null`. Missing Friday times remain visibly unpublished; there is no inferred substitute from Zuhr. Malformed supplied Jumu'ah times still fail validation.
5. Added a fail-closed, same-date per-isolate response cache: a 2-minute success TTL, 15-second failure backoff, coalesced concurrent upstream reads and stale-result guards around midnight. The cache is not a global rate limiter; deployment still requires per-project/provider traffic protection.
6. Dashboard now defaults to the `/functions/v1/zakaria-timetable` path derived from a valid configured Supabase HTTPS origin, while still allowing an explicit timetable URL override. It remains in unavailable mode when unconfigured.

## Validation status

- **PASS:** Full dependency-free 81-suite run, `10,001,621/10,001,621` assertions.
- **PASS:** Syntax-only scan of 107 TypeScript and TSX source files.
- **PASS:** Heuristic credential scan.
- **PASS:** Isolated strict TypeScript check on the changed pure dashboard, parser and Edge function modules (Node stub of Deno server API); does not replace full app typecheck.
- **PASS:** ZIP archive integrity (see packaging manifest).
- **BLOCKED:** Locked npm install from offline cache (`ENOTCACHED`), complete `tsc -b`, Vitest, Vite production build and browser test of the compiled application.
- **NOT DONE:** Supabase deployment, live site format check for today's date, PostgreSQL integration, authentication/reviewer security in staging, accessibility testing on compiled app, mosque authority and religious safeguarding approval.

## Production safety and governance

This new function is a **public web scraping adapter**, not confirmation that Zakaria Masjid authorises this project or the content. Publishing it must wait for confirmation of source ownership, a live date-matched check, review of the web source's terms, global API traffic restrictions, and independent community/religious approval. In particular, the daily five-prayer table is **not proof of a current Jumu'ah congregation time**. The app intentionally hides such a time when unpublished.

The preview and test source do not constitute a published or officially endorsed service. No credentials have been inserted or production services modified.
