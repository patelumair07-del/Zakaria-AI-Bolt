# Zakaria AI v139 — Staging expenditure gate and real-build status

**Date:** 31 October 2026. **Canonical parent:** Zakaria AI v138 complete source. Preserve all seven full-page tabs, forest-green/cream/gold styling, the Deen-only scope, v107–v138 safety protections and the existing read-only website preview.

## Material code changes

1. **Explicit paid-model consent:** A manually dispatched GitHub staging run may do the HTTPS/build/CORS checks without authorizing a paid model request. The Groq-backed canary step only runs when the `approve_paid_canary` workflow input is checked. Default is **false**.
2. **Pinned disposable project:** The live-canary CLI refuses to contact any provider unless `ZAKARIA_STAGING_PAID_CANARY_APPROVED=1`, and `ZAKARIA_STAGING_EXPECTED_PROJECT_REF` exactly matches the configured HTTPS Supabase project URL. These are necessary safeguards, not proof that the project is disposable or operator-approved.
3. **Accurate technical evidence:** The final technical-staging evidence job only runs when the paid model is explicitly approved; the evidence script separately requires approval and a matching Supabase project ref. The job cannot call a skipped paid canary a successful live-provider test.
4. **New regression coverage:** `scripts/smoke-v139-paid-canary-gate.mjs` contains 24 pass/fail checks including a real CLI child-process test that fails **before network access**. Wired into `verify:offline`, both CI workflows, and npm scripts. Updated the inherited v112 release contract to require the stronger gate without dropping its 68 checks.

## Actual test evidence

- Full dependency-free regression: **304/304 suites, 105,006,767/105,006,767 reported assertions**. Most assertions are synthetic/repeated permutations, not independent Deen or live-user assessments.
- New paid-canary contract **24/24** passed; inherited staging-revision contract **68/68** passed; v138 model transport mocks **32/32** passed.
- TypeScript/TSX syntax scan **158/158**; configuration checks **18/18**; heuristic secret scan passed; both CI workflow YAML files parsed.
- `npm ci --offline`: **FAILED** `ENOTCACHED` on `yallist@3.1.1` because the package archive is not present. DNS resolution for `registry.npmjs.org` still unavailable in this workspace.
- `npm run build`: **FAILED** because React and other npm dependency typings are not installed. This is not a successful semantic TypeScript/React production build.
- No GitHub remote or connected repository is available in this chat to dispatch a workflow. No live Supabase Auth, PostgreSQL, Groq provider, deployed HTTPS site, browser React build, or account-deletion flow was executed.

## Releasing the verified build

1. **Use only this v139 complete source** in an approved private GitHub repository. Follow `V139-GITHUB-AND-STAGING-RUNBOOK.md`.
2. Run `Zakaria AI - Real React dependency and build proof` via workflow dispatch; examine Node 22 and 24 results and compiled artifacts. This build job requires no Supabase/Groq keys.
3. After a real successful React build, provision a disposable/isolated Supabase staging project with the required PostgreSQL migrations/RLS, a trusted single-IP gateway and approved origins. Verify its deployment and source revision independently.
4. Only for an explicitly approved test with an operator-authorized model budget, check `approve_paid_canary` and pin `ZAKARIA_STAGING_EXPECTED_PROJECT_REF` to the intended disposable project. A passing canary is **not** launch approval.
5. Obtain qualified religious-source review, safeguarding, privacy and accessibility sign-off before public use.

**Progress indicators (planning estimates):** IP **99.2%**, PLR **55.5%**, unchanged. This iteration prevents unapproved paid staging calls; it does **not** unblock npm or establish production readiness.
