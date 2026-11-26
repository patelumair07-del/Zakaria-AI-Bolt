# Zakaria AI — RC91 development scorecard

**Snapshot:** 26 November 2026  
**Source of truth:** `patelumair07-del/Zakaria-AI-Bolt`  
**Active application candidate:** PR #22, branch `fix/rc88-vite-6.4.6-security`  
**Documentation candidate:** PR #23, branch `docs/rc89-staging-security-clarity`

These percentages are planning estimates, not automated measurements or claims that the latest candidate has passed acceptance. A capability counts as complete only when it is implemented, appropriately tested, and verified in the target environment. A feature that is coded but has no approved data, credentials, or deployment is not counted as launch-ready.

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

- **Product/build progress: 60%** — weighted planning estimate across core app (20%), AI (20%), religious safety (15%), local knowledge (15%), security (10%) and QA (10%). The weighted mean is 60.3%, rounded to 60%; the remaining 10% of the scorecard is reserved for integration/maintainability work not yet separately scored. Deployment is tracked separately.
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
