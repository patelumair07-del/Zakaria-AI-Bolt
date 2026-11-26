# Zakaria AI — RC91 development scorecard

**Snapshot:** 26 November 2026 — RC92 follow-up  
**Source of truth:** `patelumair07-del/Zakaria-AI-Bolt`  
**Active application candidate:** PR #22, branch `fix/rc88-vite-6.4.6-security`  
**Documentation candidate:** PR #23, branch `docs/rc89-staging-security-clarity`

These percentages are planning estimates, not automated measurements or claims that the latest candidate has passed acceptance. Verification progress is reported separately from product/build progress and launch readiness. A capability counts as complete only when it is implemented, appropriately tested, and verified in the target environment. A feature that is coded but has no approved data, credentials, or deployment is not counted as launch-ready.

## Progress estimates

| Workstream | Estimate | Evidence and remaining work |
|---|---:|---|
| Core application foundation | 85% | Existing application and broad route/UI test coverage exist. Latest RC91 candidate still needs exact-commit regression verification. |
| AI chat and provider integration | 60% | Secure server-side provider path and request validation exist. Provider credentials are not configured; live AI is therefore not operational. |
| Religious safety and source grounding | 75% | Explicit Qur'an verse retrieval, citation scanning, fallback responses, and hadith citation restrictions exist. Hadith retrieval and independent scholarly/source review are not implemented. |
| Zakaria-specific knowledge | 10% | Safety rules explicitly prevent guessing local information. Approved mosque/community source ingestion, provenance review, freshness and retrieval are still outstanding. |
| Security and privacy controls | 75% | Verified-account auth, fail-closed DB rate limits, explicit-origin CORS, bounded payloads and session cancellation protections exist in code. Latest changes are untested; staging isolation and live two-account acceptance remain outstanding. |
| Automated QA and release verification | 50% | Earlier exact-candidate checks passed before later commits. Latest CI attempts failed before workflow steps, leaving RC90/RC91 tests unexecuted. |
| Staging and production release path | 10% | Staging plan and safe configuration gates are documented. No separately verified staging endpoint, approved credentials, release acceptance or deployment exists. |

### Overall estimates

- **Product/build progress: 59%** — weighted planning estimate across core app (20%), AI (20%), religious safety (15%), local knowledge (20%), security (15%) and QA (10%). The weighted mean is 58.5%, rounded to 59%. Deployment is tracked separately.
- **Verification progress: 50%** — planning estimate for completion of the verification workstream, not a pass rate. The earlier RC88 baseline had passing isolated build/unit/browser evidence, but later RC90, RC91 and RC92 changes have not been executed in a test environment. Latest observed RC92 workflow attempts (RC44 run #97, real-build run #193 and Windows fallback #20) all failed before recorded steps; every job returned no step records and no logs. The newest provenance-test commit has no subsequent workflow evidence yet.
- **Launch readiness: 27%** — deployment, exact-commit QA, staging isolation, approved knowledge content and operational credentials remain major blockers.

These numbers are intentionally conservative. They should move only when evidence changes, not merely when code is committed.

## RC91 change included in the current candidate

PR #22 includes migration `20261126180500_bounded_rate_limit_retention.sql` (commit `bafeb0ae30ce686cf943c5eb28e6a6769e01ba3f`). It adds an index and opportunistically removes at most 500 rate-limit rows older than 24 hours per RPC call. It preserves service-role-only execution. It is committed but unapplied and untested; it is not a scheduled cleanup guarantee.

## Critical launch blockers

1. Obtain an authorised runner or build environment with private repository access and execute the exact latest commit.
2. Add and execute database migration tests, including concurrent increments, stale-row pruning, service-role permissions and failure behaviour.
3. Establish a genuinely isolated staging Supabase project and separately configured staging function; do not repoint the production function.
4. Configure provider credentials only as staging server-side secrets, with spending limits and rotation.
5. Obtain authorised Zakaria Masjid/community source material, record provenance and approval, then build versioned retrieval with freshness and review controls.
6. Complete two-account, anonymous/expired token, origin, payload, timeout, cancellation, source-grounding and browser acceptance.
7. Obtain explicit release approval before merging or deploying.

## Safety and release status

- PR #22 and PR #23 remain drafts.
- No production or staging deployment has been performed.
- No database migration has been applied.
- No provider secrets have been inspected or configured.
- No religious/community content has been published or represented as officially approved.
- SSO and all authentication boundaries remain intact.


## RC92 source-provenance hardening (26 November 2026)

The application draft now tightens the knowledge retrieval trust boundary:
- Knowledge documents require a traceable source reference, a named approver, an approval timestamp and a last-reviewed timestamp at the type level.
- Runtime eligibility rejects missing or malformed approval/review timestamps, missing source references, non-HTTPS URLs and URLs containing embedded credentials. Documentary references remain supported when non-empty.
- Existing verified-status, explicit approval and category-to-provenance matching remain required.
- Corrected stale comments in `supabase/config.toml` that still described the endpoint as unauthenticated, IP-limited, fail-open and wildcard-CORS. The comments now match verified-account auth, fail-closed account rate limiting, explicit-origin control and server-side provider secrets; the actual function settings were not changed.
- Replaced the obsolete root README, which described an earlier demo-only app and three knowledge modules, with the current React/Edge Function architecture, eight empty knowledge categories, actual security gates, provider-not-configured state, verification commands and release limitations.
- Added `docs/RC92_KNOWLEDGE_INGESTION_PLAN.md` defining source classes, approval lifecycle, version/hash binding, freshness rules, retrieval provenance, prompt-injection handling and minimum acceptance tests. It is design-only; no content or approval authority was added.
- Regression coverage now includes missing references, unsafe URLs, embedded credentials, missing approval/review timestamps and a valid HTTPS reference.

This is a code and test change only. It has not been executed because the latest GitHub Actions jobs again failed before steps. The eight Zakaria knowledge modules remain intentionally empty; no mosque timetable, announcement, programme, contact detail or religious source content has been added.