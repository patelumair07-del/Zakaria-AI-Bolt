# Zakaria AI v75 — next engineering gates (no user action required for current code package)

1. On a network-enabled CI runner, run `npm ci`, `npm run verify:offline`, `npm test`, `npm run typecheck`, `npm run build`, `npm run smoke:browser`.
2. In an isolated Supabase project, deploy only after testing the public `zakaria-timetable` endpoint: confirm `GET` 200 on a real complete *current* timetable or a safe 503 when unavailable, and confirm `OPTIONS`/405/no body behavior. Check the Edge runtime and privacy limits.
3. Run SQL migration and RLS/concurrency tests against disposable PostgreSQL; verify saved-chat quotas and reviewer draft permissions.
4. Add network-edge rate limits / caching and abuse monitoring for the public function, above its per-isolate coalescing. No browser user's session cookie is needed for the timetable.
5. Complete real-browser accessibility/mobile and sign-in/account switching tests; security/privacy audit; live provider and citation tests; independent Islamic and mosque review.
6. Verify current source ownership, the permission to ingest mosque timetables and the separate Jumu'ah publication source. Do not publish or call this officially approved beforehand.

No production deployment was performed in the v75 development session.
