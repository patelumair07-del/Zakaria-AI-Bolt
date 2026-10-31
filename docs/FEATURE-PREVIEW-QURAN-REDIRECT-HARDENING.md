# Feature preview — Qur'an lookup redirect hardening

Date: 24 October 2026

## Before the change

The Qur'an lookup used a fixed `alquran.cloud` URL, checked the response shape and translation edition, and applied a timeout. However, the HTTP client used its default redirect behaviour. If the fixed source returned a redirect, the client could automatically follow it instead of refusing the unexpected destination.

### Preview: ordinary valid reference

**User:** Can you explain Qur'an 2:255?

**Zakaria AI (intended behaviour):** I can explain the meaning of Ayat al-Kursi and distinguish the retrieved English translation from interpretation. I’ll identify the source and avoid presenting a translation as the Arabic original.

This ordinary valid-reference experience is not intended to change.

## After the change

Both the browser-side Qur'an lookup helper and the server-side Edge Function now set `redirect: "error"`. Unexpected HTTP redirects fail closed; they are not followed. A failed retrieval is not evidence that the source text was verified, and the app must not claim the translation was retrieved successfully.

### Preview: source unexpectedly redirects

**User:** Can you explain Qur'an 2:255?

**Source behaviour:** The configured endpoint responds with a redirect.

**Zakaria AI (implemented outcome):** I couldn’t retrieve that Qur’an verse from the configured source just now, so I won’t guess or quote it from memory. Please try again shortly.

The Edge Function returns a dedicated `424` source-unavailable status when an explicit verse lookup fails; the frontend translates that into the message above. This prevents the model from silently filling the missing source with a remembered or invented quotation. This is a behaviour preview, not a screenshot or a live API test. Local regression assertions cover the source branch and frontend status handling; full Vitest and live API behaviour remain unverified because the dependency-backed test runner and live integration environment are unavailable here.

## Why this matters

The Qur'an retrieval endpoint is a trusted source boundary. Redirect rejection reduces the chance of silently following an unexpected destination and keeps the provenance claim tied to the configured endpoint. It does not independently authenticate the source, verify tafsir, or establish scholarly correctness.

## Verification

- `scripts/smoke-quran-provenance.mjs`: 8/8 source-level assertions pass.
- `npm run verify:offline`: 336/336 assertions across 19 dependency-free suites pass.
- `npm run syntax:scan`: 73 TypeScript/TSX files, zero syntax diagnostics.
- `npm run scan:secrets`: heuristic scan passes.
- `npm test`: blocked (`vitest: not found`); live API and deployed Edge Function not tested.
