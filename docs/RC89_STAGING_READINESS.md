# RC89 — staging AI readiness and safe workaround plan

## Current verified source state

The frontend staging session helper accepts the dedicated staging Supabase project and only supplies a live-AI access token when all of these are true:
- staging authentication is explicitly enabled in the build;
- the user has a valid, non-expired, verified session;
- the live-AI staging flag is explicitly enabled;
- the configured function slug is exactly `zakaria-ai-chat-staging`.

The provider client accepts only the two known function slugs: `zakaria-ai-chat` and `zakaria-ai-chat-staging`.

The repository's Supabase function configuration currently declares only `zakaria-ai-chat`. No separately deployed `zakaria-ai-chat-staging` endpoint has been verified. Therefore, do not enable the staging live-AI build flag or point it at production as a workaround.

## Safe workaround

Continue validating the frontend and edge-function code without deploying either function:
1. Keep `VITE_ZAKARIA_STAGING_LIVE_AI=false` in ordinary builds.
2. Exercise provider request construction, missing-session rejection, invalid-session rejection, session expiry and cancellation with mocked fetch/auth responses.
3. Test the edge handler in an isolated local Deno/Supabase test harness with fake auth, RPC and provider responses; never use production credentials.
4. Keep the staging auth, vault and timetable flags disabled unless the dedicated staging project and test accounts have been separately approved.
5. Treat a local/mock pass as code-level evidence only, not proof of deployed staging security.

## Requirements before a staging live-AI endpoint exists

- Confirm ownership and isolation of the dedicated staging Supabase project.
- Create a separate staging function configuration and endpoint; do not rename or repoint the production function.
- Require verified non-anonymous user tokens inside the handler.
- Set an exact staging-only `ZAKARIA_ALLOWED_ORIGIN`.
- Confirm database-backed rate limiting fails closed and is scoped to verified account IDs.
- Configure provider credentials only as staging server-side secrets, with a spending cap and rotation plan.
- Test two distinct accounts, anonymous and expired tokens, wrong origins, missing secrets, RPC failure, provider timeout, cancellation, payload limits and source-citation safeguards.
- Obtain explicit staging deployment permission before deploying. Production remains out of scope.

## Configuration documentation correction

The previous `supabase/config.toml` comments described per-IP rate limiting, fail-open behaviour and wildcard CORS. Those comments did not match the handler. The handler requires a verified non-anonymous account, uses a database-backed per-account limit that fails closed, and checks an explicit allowed origin. The config comments have been corrected in this branch; runtime behaviour has not been changed.

## CI/browser verification workaround

If GitHub-hosted runners remain unavailable, use an isolated ephemeral sandbox or a local runner to execute the exact lockfile workflow commands. Record commit SHA, Node version, npm version, command output and exit status. This is supplemental evidence only and must not be labelled as a successful GitHub Actions run. Browser acceptance should run against the exact commit and wait for the target page's rendered landmark after navigation.

## Observed verification blockers (26 November 2026)

- GitHub Actions run 165 (`45866177151`) failed before any job step executed. Both Node 22 and Node 24 jobs reported `runner_id=0`, an empty runner name and an empty steps array. This confirms runner allocation/startup failure for that run; it does not test the application.
- A fresh isolated Vercel desktop was created as an alternate execution route. A direct shallow clone of the private GitHub repository failed because the sandbox had no GitHub credentials (`could not read Username for 'https://github.com'`). No credentials were copied into the sandbox and no authentication boundary was bypassed.
- Therefore, the RC32 browser rerun and a fresh exact-commit build have not been completed in this execution cycle. The earlier RC88 sandbox results remain valid only for the exact source/commit on which they were originally run; they do not verify the later RC32 test-only commit.
- Practical next workaround: attach a repository-authorised self-hosted runner or use a trusted environment already authorised to read this private repository. Run the normal workflow commands against the exact commit and preserve full logs. This must remain separate from production deployment.

## Release gate

No staging deployment, production deployment, database mutation, secret inspection, SSO change, merge or religious-content publication is authorised by this document. These require separate explicit approval.


## Follow-up CI observation — run 166

- GitHub Actions run 166 (`45866330546`) was triggered for this documentation branch and completed as failed approximately three seconds after creation.
- Both matrix jobs (Node 22 and Node 24) completed as failed. The workflow-job API returned an empty step list for both jobs; no checkout, dependency installation, test, typecheck or build step is recorded.
- The job-log endpoint did not return a retrievable log artifact. This is consistent with a pre-step runner/startup failure, but this run does not expose enough job metadata to independently confirm the runner ID. Do not classify it as an application test failure or a passing CI run.
- The workflow definition uses GitHub-hosted `ubuntu-24.04` runners. Repeated retries of the same runner allocation path are not a useful workaround; use an authorised self-hosted runner or trusted authorised checkout environment when one is available.

## Follow-up CI observations — runs 167–168 and RC44 run 72

- Run 167 (`45866934088`) on this documentation branch failed in both Node matrix jobs. The job-step API returned no recorded steps and logs were unavailable; this is not application test evidence.
- Review of the RC44 workflow found its pull-request trigger was restricted to PRs targeting `main`, and its job conditions only admitted the older RC32 lockfile branch. That meant RC88 PR #22, targeting the RC66 checkpoint, would not receive the full build and Chromium acceptance jobs even if runners were healthy.
- Corrected RC44 in commit `a84a4ac817f07e40c0583ced6914458cf116a9f5`: pull requests can now target the checkpoint branch, and both build and Chromium jobs explicitly include the RC88 head branch while retaining the older RC32 branch condition.
- The correction successfully caused RC44 run 72 (`45867492416`) to start for PR #22, alongside real-build run 168 (`45867492198`). Both workflows failed before recorded steps: RC44's Chromium job and both Node build jobs had no step records/logs; the separate real-build Node 22/24 jobs also had no step records/logs. This indicates the runner/startup problem persists, but confirms the RC44 workflow now selects the intended RC88 PR.
- The RC32 browser wait and RC44 trigger correction remain unverified by execution. Do not infer a passing build or browser run from the workflow being triggered.


## Follow-up CI observation — 26 November 2026, runs 172 and RC44 run 76

- After the RC90 regression-test and documentation commits updated PR #22, GitHub started real-build run 172 (`45868076578`) and RC44 full-acceptance run 76 (`45868076536`).
- Both runs completed as failed. The job API returned `steps: null` and no log URLs for the Node 22/24 jobs; RC44's Chromium job also had no recorded steps or logs.
- These runs provide no evidence that checkout, dependency installation, tests, typecheck, build or browser acceptance executed. Treat them as another runner/startup failure, not application test failures.
- The newly added in-flight session-change regression test remains unexecuted. Do not mark it as passing.
- The latest RC88 PR head is `f8f42a749579a95d289ce97cf91474c7bcfb957a`. RC88 remains a draft PR and is not merged.


## RC90 alternate verification route — 26 November 2026

- Added `.github/workflows/rc90-windows-verification.yml` on the RC88 branch to run the dependency audit, TypeScript check, complete npm test script and production build on GitHub-hosted Windows 2025 runners, across Node 22.16.0 and Node 24.
- This is an additional verification route, not a replacement for Linux Chromium acceptance. It uses read-only repository permissions, no secrets, no staging or production credentials, and no deployment steps.
- The workflow is restricted to same-repository pull requests whose head is `fix/rc88-vite-6.4.6-security`, plus manual dispatch. Its first run must be observed before treating the alternative as viable.
- Commit adding the workflow: `2b12ea9617d824170a9c267fb33a5fb165d56b0b`.


### RC90 Windows fallback first-run result

- Windows fallback run #1 (`45868439421`) was triggered for PR #22 after the workflow commit.
- Both Windows / Node 22.16.0 and Windows / Node 24 jobs failed before any step was recorded. The job metadata returned `steps: null` and no log URLs.
- The Linux real-build run #174 (`45868439316`) and RC44 acceptance run #78 (`45868439813`) failed in the same pre-step/no-log state.
- Therefore changing runner OS did not solve the current execution blocker. No Windows or Linux build/test result is available. This points to a broader hosted-runner provisioning/dispatch issue, but the available metadata does not establish its exact cause.
- Do not continue blind retries. Next legitimate alternatives are an authorised self-hosted runner or an independently authorised build environment with access to this private repository.


## RC90 AI transport cancellation hardening

- Static review found that an abort during response-body streaming was caught and labelled as a generic invalid response, even though the underlying reason could be logout/account switching or timeout.
- Updated the live provider to classify an aborted body read as cancellation/session change and discard the response. Added a regression test with a deliberately pending response stream, then changes the account session and asserts the stale response is rejected.
- Commits on PR #22: `234947b2da2016b1033ac5d5c61ce3f3e182afac`, `ab9101b3c19d6197bdad17e816ff7b892d75bd8f`.
- The test is committed but not executed. The Windows and Linux runner attempts remain blocked before steps.


### RC90 response-stream cancellation regression follow-up

- The cancellation hardening commit triggered Windows fallback run #5 (`45868681617`), real-build run #178 (`45868681666`) and RC44 acceptance run #82 (`45868681716`).
- All three failed before recorded steps. Windows Node 22/24, Linux Node 22/24 and Chromium jobs returned `steps: null` and no log URLs.
- This confirms the runner provisioning problem persists across both Windows and Linux labels. The new response-stream regression test and code change remain unexecuted; no passing result is claimed.


## RC91 — rate-limit counter retention review

Static review of the original rate-limit migrations found that `rate_limit_windows` had no cleanup mechanism. The migration comments explicitly deferred cleanup, which meant fixed-window rows could accumulate indefinitely.

PR #22 now contains migration `20261126180500_bounded_rate_limit_retention.sql` (commit `bafeb0ae30ce686cf943c5eb28e6a6769e01ba3f`) with these changes:
- Adds an index on `window_start` to support stale-row selection.
- The existing service-role-only `increment_rate_limit` RPC opportunistically deletes at most 500 rows older than 24 hours per call.
- Validates the identifier length and positive window timestamp before touching the table.
- Retains `SECURITY DEFINER`, fixed `search_path`, and explicit revocation from PUBLIC, anon and authenticated, with EXECUTE granted only to service_role.
- Does not require pg_cron and does not add any new edge endpoint.

Limitations:
- This is bounded opportunistic cleanup, not a scheduled retention guarantee. If the endpoint receives no traffic, old rows remain until the next RPC call.
- A large historical backlog is drained over multiple calls, at no more than 500 deletions per call.
- The migration is committed but has not been applied to any database. SQL execution and concurrency behaviour have not been tested.
- No production or staging database was changed.
