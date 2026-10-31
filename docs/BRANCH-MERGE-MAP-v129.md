# Zakaria AI v129 — merge provenance and conflict resolution

This release began from the *later security* v128, **not** editorial v128. It was an explicit two-branch merge rather than silently renaming a fork.

| Area | Authoritative source | Reason |
| --- | --- | --- |
| Account API, auth state, saved-chat security, account deletion, Supabase Edge functions | Later security v128 | Preserve confirmed-account recovery, cross-account isolation, login-step-up and database deletion throttling |
| AccountPanel | Security v128 + narrowly added pagehide/BFCache private-form cleanup | Avoid restoring the earlier unsafe unconditional session clear on recovery, signout and deletion |
| Hero, SevenPageDepth, PageMasthead, seven-page JSON, editorial CSS, home layout | Editorial v128 | Keep redesigned seven separate full pages |
| DeenPracticeTools, reflection-storage, opt-in privacy copy | Editorial v128 (one initialization-order bug corrected) | No default unencrypted reflection auto-save |
| Downloadable HTML and static PWA index | Editorial v128 visual base + security v128 JavaScript controls | Keep redesigned pages without losing skip link, heading focus, mobile accessibility, private-data lifecycle or stale-question protections |
| PWA service worker and fingerprint manifest | v129 revision based on editorial v128 | Recalculate and enforce actual current SHA-256 public bytes; cache no personal data |
| Regression, CI and docs | Combined security and editorial checks, plus new v129 35-check guardrails | Prevent either branch silently dropping tests next time |

### Known limitations

Source and mocked unit tests do not prove a real React build, safe account-token handling against XSS, Supabase row-level security, live Deen answers, real offline PWA installation, live domain or official Masjid approval. Review and verify all of these before any public launch. This file documents merge choices; it does **not** certify code or access to production systems.
