# Zakaria AI — v74 recovery, browser retry and progress

Date: 28 October 2026. Targets remain **100% implementation and 100% production launch readiness**.

## Source provenance and scope

The last **complete recoverable ZIP** was v72. The previous conversation described ongoing v73 work, but a complete v73 source ZIP was not available in this environment. v74 is a rebuilt continuation **from v72 source**, not a verified byte-for-byte superset of every v73 change. In particular, do not assume v73's un-packaged read-only timetable Edge Function and other unrecoverable changes are in this ZIP.

## Scores (planning estimates, not formal certification)

| Metric | v72 packaged baseline | v74 audited continuation | Final goal |
|---|---:|---:|---:|
| Implementation estimate | 76.1% | **76.6%** | 100% |
| Production readiness | 49.0% | **49.0%** | 100% |
| Dependency-free tests passing | 10,001,500 / 76 suites | **10,001,571 / 79 suites** | maintain and improve |
| Real browser verification | blocked | **11/11 standalone old-preview checks pass** | compiled application end-to-end |

Earlier v73 conversation quoted 78.3% implementation, but that was an estimate on a work-in-progress copy, not an archived source deliverable we can fully verify here. It is not defensible to apply that percentage automatically to the recovered v74 package.

### Equal-weight implementation workstreams

| Workstream | v72 | v74 | Note |
|---|---:|---:|---|
| Core chat/interface | 88 | 88 | Live app unbuilt |
| Deen-only safety | 79 | 79 | No independently reviewed content added |
| Source provenance | 87 | 87 | No fresh source approval |
| Verified local Zakaria knowledge | 47 | 47 | Live sources and governance outstanding |
| Accounts/data controls | 71 | 73 | Encrypted exports, validated private chat archive parser |
| Deen practice tools | 93 | 94 | DST-correct countdown calculations |
| Accessibility/privacy/responsive UX | 81 | 83 | Passphrase UI, warnings, private preview lock/timeout |
| Automated verification | 98 | 98 | 79 offline suites; no compiled build |
| Deployment/live integrations | 22 | 22 | npm/production integration blocked |
| Review/governance | 95 | 95 | Human approval required |
| **Arithmetic mean** | **76.1** | **76.6** | **100** |

### Production evidence (unchanged 49%)

- 29/30 offline source and security hardening
- 20/20 dependency-free tests, syntax scan, heuristic secret scan
- 0/15 locked dependencies + React/Vite/Vitest production gates
- 0/20 real disposable PostgreSQL/Supabase/provider integration
- 0/15 **compiled app** browser, current official source validation and independent religious/mosque review

The static legacy HTML preview rendered in Chromium by injecting its HTML directly into a browser page; that is a separate 11/11 demo-smoke success, not compiled React or Supabase verification. `file://` navigation returned `ERR_BLOCKED_BY_ADMINISTRATOR` and npm registry lookup returned `EAI_AGAIN`.

### Features reconstructed/added in this package

1. A shared local-only AES-256-GCM/PBKDF2-SHA256 encrypted-backup format with 310,000 derivation iterations, random 16-byte salt and 12-byte nonce, fixed authenticated backup purpose, strict envelope/size validation and no stored passwords.
2. Password-protected study-notebook download and import. Source references are revalidated by existing notebook import logic **after** decryption. Explicit warnings before unencrypted text/JSON downloads.
3. Password-protected saved-chat export and local-only archive preview. Unlocked preview automatically clears on tab hide, page exit, after 15 minutes or after loading a chat. It does not upload or restore conversations into Supabase.
4. Strict saved-chat archive parsing: validates format, version, timestamps, IDs, source metadata and limits; discards unknown private object properties.
5. London actual-instant countdown math for spring-forward and fall-back clock changes (including repeated autumn times), without inventing prayer times.
6. 71 new deterministic offline assertions and 11 Chromium **standalone-preview** checks.

### Outstanding launch blockers

- Restore a complete source archive of all intended prior changes, or reimplement and review them carefully.
- Run `npm ci`, full semantic TypeScript typecheck, Vitest, Vite build and compiled React browser checks on a network-enabled machine/CI.
- Run disposable PostgreSQL migrations and concurrency/RLS tests; then staged Supabase Auth, saved chats, reviewer controls and Edge Functions.
- Confirm mosque authority over sources, current timetable correctness, privacy/data retention and independent religious/safeguarding review.
- Perform accessibility, mobile-device and hostile-content end-to-end tests on the compiled deployment.

The ten-million assertion figure includes 9 million repeated numeric Qur'an boundary checks and 900,000 generated citation URL cases; it is not 10 million independently verified Islamic answers.
