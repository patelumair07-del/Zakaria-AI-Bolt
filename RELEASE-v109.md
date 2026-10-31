# Zakaria AI v109 — canonical continuation of Claude's v108

Date: **29 October 2026**. Branch parent **exact user-supplied `Zakaria-AI-v108-claude.zip`**; no rebase from ChatGPT v105/v106. The ZIP originally has the legacy folder name `Zakaria-AI-Bolt-v106`; the new handoff renames only the folder to `Zakaria-AI-v109` to make the branch unambiguous. The original v108 code and safety fixes are retained except for the changes documented below.

## Implemented

1. Introduced shared `src/features/account-deletion-messages.ts` with cautious pre-delete, success and retention messages. A successful Supabase Auth deletion is not claimed to prove erasure of backups, logs, downloads, browser data or unverified database cascade. The account UI, Privacy Notice and Help & Privacy share these messages.
2. Always clear the sensitive **account-deletion password input** in `finally`, even on a failed attempt. Do not weaken Claude's server-confirmation, 5-minute AMR step-up, password re-entry, origin restriction or attempt-limit checks.
3. Added source-dated **Community official contact card**, including the Masjid and Education Centre addresses and phones verified on the official contact page on 29 Oct 2026. Explicitly warns that parking, accessibility, women's facilities and current times remain unverified. The Visitor Guide now links directly to the official contact page without claiming facility availability.
4. Created `docs/FACTS-AND-RETENTION-v109.md`, a release facts/retention ledger covering verified and not-yet-verified claims, source integrity (including unrelated promotional text on some official-domain pages), backups and cleanup validation requirements.
5. Added `scripts/smoke-v109-retention-source-provenance.mjs` with **58 assertions**, hooked into the complete offline runner, npm scripts and CI. Updated the outdated account-deletion source test to reject its former unsafe UI wording rather than require it.
6. Fixed `scripts/verify-v94-release-config.mjs` so full-line TOML comments between the account-delete function heading and `verify_jwt = true` do not create a false release failure. The key MUST still be true; 18 configuration gates pass.

## Evidence actually collected in this environment

- 268/268 offline suites, **105,005,298/105,005,298** reported assertions. Most assertions are repeated or procedural stress cases; this is NOT independent audit of 105m real conversations.
- New retention/provenance checks 58/58; Claude's v108 mocked account deletion 39/39; Claude's v107 topic triage 136/136; formerly environment-sensitive v88 mock Edge routing 168/168; older account-deletion source checks 8/8; privacy notice checks 10/10.
- Syntax scan: 153 TS/TSX files with zero syntax diagnostics; secret-pattern scan passed; release-config source check 18/18; new TypeScript message module semantic check passed.
- Real `npm ci --offline` **FAILED** due to missing `yallist@3.1.1` cached archive; `npm run build` **FAILED** because React/Vite/Vitest declarations are unavailable; all full-project semantic typecheck, Vitest, compiled browser smoke, deployed provider, migrations/RLS and real AMR time-window behaviour remain unverified.
- Official contact source: https://www.zakariamasjid.org.uk/contact ; checked 2026-10-29. No official endorsement or live accessibility/parking check.

## Outstanding launch blockers and recommendation

**PLR remains 55.5% (planning estimate)**. Implementation estimate **97.2%** (previously 97.0%). These are subjective planning estimates and not an external certification.

- Run `npm ci`, typecheck, Vitest, production build and compiled browser tests in a network-connected pinned Node 22 environment; do not claim success based on syntax-only checks.
- Verify Claude's `amr` timestamps, fresh sign-in, refresh behaviour, identity, and cascade cleanup against a disposable Supabase project. A missing AMR could legitimately block deletion until properly configured.
- Upgrade the per-instance in-memory deletion attempt counter to a shared database-backed rate limit before public deployment.
- Approve real backup/log retention periods, local-data handling, disposal, and privacy-request contact with the operator; ensure no unsupported GDPR compliance claims.
- Verify mosque parking, accessibility, women's facilities and time-sensitive community data with the mosque; review external scraped source integrity; independently review Islamic/safeguarding content.
- **No hosted Zakaria AI URL is verified.** A source ZIP or standalone HTML preview does not equal a deployed functional site.

## Canonical next step

**Give Claude or another editor only `Zakaria-AI-v109-canonical-from-v108.zip` as its sole starting application source.** `Zakaria-AI-v108-claude.zip` is its direct parent and must not be edited in parallel. The optional `Zakaria-AI-v108-to-v109.patch` documents the exact edits for review. Keep v109 as the base for v110 and beyond.
