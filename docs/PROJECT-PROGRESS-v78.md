# Zakaria AI v78 — deployability evidence and compiled asset validation

**Date:** 28 October 2026. **Base:** complete verified v77 source ZIP. This is an incremental source release, not a deployment.

## Progress toward the two 100% targets

| Measure | v77 | v78 | Reason |
|---|---:|---:|---|
| Estimated implementation completeness | 80.2% | **80.8%** | Deployed-app release checker now validates actual built assets, response headers, complete payloads, and compression; new deterministic integration tests |
| Estimated production launch readiness | 50.0% | **50.0%** | No compiled React build, real HTTPS staging site, Supabase or database deployment was available to validate. Local evidence does not justify a readiness increase |
| Offline suite | 10,001,728 / 10,001,728, 87 suites | **10,001,755 / 10,001,755, 88 suites** | 27 added staging-asset checks, including actual local HTTP and gzip transfer |

These percentages are *roadmap estimates*, not certified correctness or mathematical coverage. The ten-million assertion count includes 9,000,000 repeated/generated Qur'an verse index boundary checks and 900,000 generated citation URL checks—not millions of independent Islamic religious fact checks.

## Implemented in v78

The `scripts/check-staging-release.mjs` production preflight (previously HTML/headers only) now validates that every declared compiled Vite JS/CSS entrypoint:

- is a same-origin, content-addressed `/assets/` path, and that exactly one module JS entrypoint is listed;
- has a real HTTP 200 response, the expected JavaScript/CSS MIME type and `nosniff`;
- has correct `public, immutable` cache headers for hashed deployment assets;
- has a nonempty *fully streamed* body capped at 5 MB per asset, instead of just a convincing prefix;
- is not HTML served by a broken SPA rewrite rule; and
- has transfer integrity matching `Content-Length` for uncompressed responses, while correctly treating gzip/Brotli headers as transferred (compressed) sizes rather than decoded stream sizes.

It uses no cookies or credentials, refuses redirects, and bounds each network request to ten seconds. The parser ignores the application's explicitly permitted Google Fonts external CSS rather than falsely classifying it as a broken local asset. Unexpected external scripts/stylesheets are rejected. Existing root HTML and CSP checks remain active.

**Limitation:** It is a deployability *preflight*, not an automated UX test or security penetration test. A successful asset fetch alone does not prove the React UI mounts or AI interactions function. Run the existing full compiled Chromium smoke and staging Supabase integrations separately.

## Verification actually performed

1. `node scripts/smoke-v78-staging-assets.mjs`: **27/27**. Includes local real HTTP JS/CSS retrieval, gzip compression, and a rewrite-to-HTML failure case. Additional mocked edge cases: missing scripts, external URLs, path traversal, truncated/oversized streams, incorrect MIME/caching/nosniff, missing body, redirects/credentials.
2. `node scripts/verify-offline.mjs`: **10,001,755/10,001,755 across 88 suites**.
3. `node scripts/syntax-scan.mjs`: **108 TS/TSX files parsed**, no syntax diagnostics.
4. `node scripts/scan-handoff-secrets.mjs`: **passed heuristic sensitive-token scan**, not comprehensive.
5. `npm ci` was attempted but did not complete in this runtime. The partial `node_modules` tree has **no React, TypeScript, Vite or Vitest entrypoints**. `npm run build` failed due to missing type definitions. **Full production build and Vitest are BLOCKED, NOT PASSED**. Partial dependencies are excluded from the ZIP.
6. `ZAKARIA_STAGING_URL` is not set. There has been **no real staging-host inspection**. The deployed-app gate is unverified against real hosting.

## Absolute blockers to public launch

- Complete clean lockfile `npm ci`, strict semantic TypeScript, Vitest, Vite compilation, and Chromium smoke on the actual compiled React app.
- Live HTTPS staging preflight, verified assets, CSP compatibility, and actual Supabase chat/auth/Edge requests.
- Disposable PostgreSQL migration, RLS, concurrent quota, reviewer permissions, deletion and privacy tests.
- Verified live mosque timetable, any separate Friday schedule, permissions to use official information, and community/mosque owner approval.
- Verified under-13 server-side registration control and independent safeguarding, privacy and scholarly review. **Keep public signup disabled until this is resolved.**

## Next meaningful readiness milestone

Use the packaged project in a network-enabled, controlled CI runner. Execute `npm ci`, `npm run build`, `npm test`, `npm run smoke:browser`, and the disposable PostgreSQL suite. Deploy **staging only**, then set `ZAKARIA_STAGING_URL` and run `npm run verify:staging`. This is where the production-readiness estimate can legitimately increase. Do not deploy publicly before the human review and safeguarding sign-off.
