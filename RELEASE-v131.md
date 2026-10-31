# Zakaria AI v131 — bounded chat-history transport and accurate project progress

**Date:** 30 October 2026. **Single canonical parent:** `Zakaria-AI-v130-COMPLETE-SOURCE.zip`, itself based on the unified v129. No prior security or editorial branch was rebased into this release.

## Real changes

1. Added `src/features/chat/transport-history.ts` and wired it into the production React chat hook and live Supabase Edge provider. Optional history sent to the Edge service is now *revalidated in the browser*: the last 20 candidate turns only; explicitly `user` or `assistant`; nonempty string content; max 2,000 characters per turn; recognised passwords/contact/card details skipped; transient/error entries skipped. Extra properties such as unrelated account fields are stripped from transmitted turns. An oversized turn is excluded whole rather than silently truncating religious context. Consent remains **off by default** and the Edge Function independently validates all input.
2. Saved-account chat replacement is bounded to the last 100 candidates and skips malformed, transient and oversized entries. Assistant answers may be up to 20,000 characters; user turns remain limited to 2,000. Saved-chat loading still resets prior-turn-sharing consent, and in-flight old requests are still cancelled.
3. Updated browser notice and privacy text to describe omitted oversized/malformed earlier messages without claiming perfect private-data detection.
4. Added `scripts/smoke-v131-history-transport.mjs`: 47 focused executable checks including mocked HTTP request inspection, negative private-data/role cases, loaded-conversation limits and source contract checks. Wired into `verify:offline`, the npm script, and GitHub Actions CI. Previous release checks retained.
5. Produced versioned progress evidence and a local HTML progress dashboard. Static preview/PWA assets are **unchanged from v129** (not a live chatbot).

## Actually verified

- Dependency-free regression: **296/296 suites**, **105,006,580 / 105,006,580** reported assertions; the huge majority of numeric assertions are synthetic repetitions, *not* independent human/scholarly review.
- Focused v131 mocked-network/history suite: **47/47**.
- v129-designed static website in Chromium: **29/29** interactions passed (not the React application or service worker install).
- Source-only 100-point release contracts **100/100**; release configuration **18/18**.
- TypeScript transpilation syntax check **158 TS/TSX files**; targeted **strict semantic typecheck** passed for the new transport module only, using TypeScript's bundler resolution.
- Heuristic secret scan: pass. No live data or credentials were used.
- `registry.npmjs.org` DNS lookup remains unavailable (`Could not resolve host`); no installed React/Vite dependencies or successful compiled production build in this environment. The live Supabase/Groq provider, PostgreSQL migrations/RLS, account-delete lifecycle, public hosting and Islamic/retention approval are **not verified**. Real local browser PWA SW+offline reload previously failed at Chrome's local HTTP navigation; this release did not claim to fix it or retest it successfully.

## IP and PLR reconciliation

The v128 **editorial branch** documented **IP 99.2%** (after 99.0% at v127 and 99.1% at its next checkpoint), while the separate v128 **security branch** retained an older 98.6% planning score. The merged v129/v130 notes incorrectly applied an even older 97.7% lineage. **Use 99.2% as the established user-tracked IP baseline** going forward; this v131 release does **not** claim additional percentage points without an agreed measurement rubric. **PLR stays 55.5%** because real deployment evidence has not improved. Both values are *subjective historical planning estimates, not measured percentages of working features.*

## Next critical actions

1. On network-connected pinned Node 22 CI, run `npm ci`, real TypeScript/Vitest, production `npm run build`, compiled Chromium browser tests, and the SW offline reload test (all must genuinely pass).
2. In an approved *disposable* Supabase project, verify PostgreSQL migrations, RLS, cross-account separation, recovery, deletion, fresh-login proof, rate limits and retention.
3. Privately deploy an HTTPS staging site from the exact Git SHA, verify the revision marker and run provider-backed Islamic QA with safe test text. Obtain source verification, scholarly/safeguarding, accessibility, privacy and retention sign-offs before live accounts or a public launch.

**Do not present the static website as a live AI service, claim mosque endorsement, or collect personal data in this unverified preview.** The only source to continue from for v132 is `Zakaria-AI-v131-COMPLETE-SOURCE.zip`.
