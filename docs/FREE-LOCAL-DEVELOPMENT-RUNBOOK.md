# Zakaria AI — free local development and validation runbook

**Purpose:** run the recovered React application locally without paid services, hosted agents or production changes.

**Canonical candidate:** `zakaria-v158-privacy-navigation-release-qa` at `4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85`.  
**Current audit branch:** `recovery/product-baseline-audit-20261130`.  
**Cost rule:** zero spend. Do not enable paid usage, provider billing, auto-reload or paid hosting.

## 1. When to use the terminal

Use the terminal for repository inspection, dependency installation, typechecking, tests, production builds and running a local preview. It is the best free route for repeatable verification because it produces exact command output and lets us inspect the same files that the browser runs.

The connected Chromebook/Linux device may be offline. If it is offline, do not claim terminal tests have run. Continue read-only GitHub source review until it reconnects.

## 2. Connect and verify the repository

Open the existing project directory. Do not clone a second copy over the original, delete branches or replace project files.

```bash
pwd
git status --short --branch
git remote -v
git branch --show-current
git log -5 --oneline --decorate
node --version
npm --version
```

Check that the remote is the original `patelumair07-del/Zakaria-AI-Bolt` repository and that the working tree is understood before editing.

If the repo is not present, clone into a new clearly named recovery directory; never overwrite an existing project directory.

```bash
git clone https://github.com/patelumair07-del/Zakaria-AI-Bolt.git zakaria-ai-recovery
cd zakaria-ai-recovery
git fetch origin
git checkout --detach 4ea6d9a556e5f5fc58beb2b2a3b57a48d08a85
git switch -c local/recovery-validation
```

The detached commit is the exact candidate; the new local branch keeps local work separate. Do not push or open a PR unless requested.

## 3. Install locked dependencies

```bash
npm ci
```

Use the committed lockfile. Do not run `npm install` to rewrite dependency versions, and do not bypass dependency or TLS checks. If the registry is unavailable, stop and report the exact error; do not fetch arbitrary packages or use a paid build service.

## 4. Free validation sequence

Run one stage at a time and preserve the complete output.

```bash
npm run typecheck
npm test
npm run build
npm run verify:dist
npm run scan:secrets
npm run syntax:scan
npm run verify:offline
```

Then run the focused product regression tests:

```bash
npm run smoke:v100-full-tabs
npm run smoke:v101-connected-pages
npm run smoke:v102-mobile-navigation
npm run smoke:v103-seven-main-pages
npm run smoke:v104-page-features
npm run smoke:v150-student-hub
npm run smoke:v151-chat-review
npm run smoke:zakaria-knowledge
npm run smoke:knowledge-provenance
npm run smoke:islamic-citation-safety
npm run smoke:privacy-disclosure
npm run smoke:study-notebook
npm run smoke:community-alerts
```

A failure in one stage is a result to investigate, not a reason to skip the rest silently. Record the command, exact commit, exit code and relevant output.

## 5. Local browser review

After the build passes:

```bash
npm run preview -- --host 127.0.0.1
```

Open the local address printed by Vite in Chrome. Review all 24 routes, direct hash navigation, browser Back/Forward, mobile widths, keyboard navigation, focus handling, reduced motion, lazy-load failures, forms, empty states and error states.

If Chromium is installed and the project's browser script can find it:

```bash
npm run smoke:browser
```

Do not install a paid browser service. If the Chromebook cannot run Chromium reliably, use its existing Chrome browser for manual local preview and document the missing automated browser evidence.

## 6. Existing GitHub Actions cost-sensitive switches

The existing CI workflow contains optional manual inputs for publishing a static Netlify draft preview and approving one Groq-backed staging canary. Keep both at their defaults (**false**). Never dispatch the workflow with `approve_paid_canary=true` or `publish_static_preview=true` under the zero-cost policy. The separate real React build workflow can run the locked build without Supabase/Groq secrets; do not enable its connected-staging input unless the user separately approves a verified free staging configuration.

GitHub Actions is not guaranteed unlimited. Use the account's included allowance only; if it is exhausted, stop hosted runs and use the local sequence below.

## 7. Explicitly out of scope for this runbook

These commands do **not** deploy or configure anything. Do not run deployment, migration, provider-canary, live staging or Netlify commands as part of ordinary local QA.

No production secrets should be copied into the terminal, source files, logs or GitHub. Do not call Groq or any other paid/usage-billed provider. Do not run live Supabase migrations or test against real user data.

## 8. Evidence record

For every run, record:

- Exact commit SHA and branch.
- Node and npm versions.
- Command and exit code.
- Test count and failures.
- Browser/device and viewport used.
- Screenshots or logs with tokens, emails and personal data removed.
- Whether the result is local, mocked, disposable or live.

Never turn a mocked test into a claim of live provider, live database, production or user acceptance.

## 9. Local preview is not production

`npm run dev` and `npm run preview` serve the app on the local machine only. They do not publish to Netlify. Production changes require a separate explicit approval and deployment review.
