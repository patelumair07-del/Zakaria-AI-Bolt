# Zakaria AI — original-product baseline audit

**Audit date:** 30 November 2026  
**Purpose:** establish the source of truth before further product development.  
**Scope:** read-only review of the original Bolt repository, the later route-migration candidate, the separate Zakaria-AI repository, and the public Netlify preview.  
**This document is an internal engineering record, not a release approval or mosque endorsement.**

## Executive finding

The strongest recoverable full-product candidate is the advanced seven-page React application in **`patelumair07-del/Zakaria-AI-Bolt`, branch `zakaria-v158-privacy-navigation-release-qa`, exact head `4ea6d9a556e5f5fc58beb4b2b2a3b57a48d08a85` (PR #20)**.

It is materially more complete than the repository's `main` branch and more faithful to the original multi-page product than the later RC31 route-migration candidate. It must remain a candidate, not be silently promoted: PR #20 is still a draft stacked on PR #19, and its base is not `main`.

The public URL `https://zakariaai.netlify.app/` currently presents a **static Community Concept Preview**, not this React application. Its own page says there is no sign-in, live AI, external analytics, server-backed account, storage or service integration; chat answers are scripted examples and interactions remain in memory. Page metadata carries `noindex,nofollow`. The live public experience therefore does not demonstrate the capabilities of the advanced React candidate.

## 1. Canonical source decision

### Selected working baseline

- Repository: `patelumair07-del/Zakaria-AI-Bolt`
- Candidate branch: `zakaria-v158-privacy-navigation-release-qa`
- PR: [#20 — v158–v164: privacy, guided learning, Rida directory, study focus & visual QA](https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/20)
- Exact PR head at audit: `4ea6d9a556e5f5fc58beb4b2b2a3b57a48d08a85`
- PR state: open, draft, unmerged
- PR base: `zakaria-v157-opt-in-course-checkmarks` (itself PR #19, also draft)
- The candidate retains the richer React app, seven primary pages, 24 navigation destinations, the original 100-requirement register and 120 proposed extensions.

This is the best source to continue auditing and developing. It is **not yet an authorised production release**.

### Why `main` is not the baseline

The default `main` README describes a small frontend concept: demo chat, five pathway cards, Home/Explore/About, and no live AI, database or external service. Its `src/App.tsx` renders the older compact Home/Chat/Pathways/About layout. That is not the richer seven-page candidate.

Do not overwrite or merge the advanced candidate into `main` until the complete branch ancestry and divergence have been reviewed. Preserve `main` as a separate historical line.

### Why RC31 is not the baseline

The later RC31/RC114 candidate has 24 legacy route IDs and 24 URL mappings, but its own route registry declares `VERIFIED_RC31_NATIVE_ROUTES = []`. Legacy-only destinations fall back to a launcher that requires the user to supply a separately preserved 1,215,744-byte HTML file. The iframe is sandboxed without `allow-same-origin`, so it cannot share the React application's localStorage. This is an incomplete migration/compatibility path, not a complete native 24-route application.

Retain its useful work as reference material; do not make it the canonical release source or discard the earlier advanced app.

### Separate `Zakaria-AI` repository

`patelumair07-del/Zakaria-AI` is a separate focused implementation with draft PRs for source attribution and multi-turn chat. Its PR descriptions state that the work is not yet build-verified and that the approved corpus is limited; it does not establish parity with the richer original app. Treat it as an implementation/reference line, not a replacement for the original product.

## 2. What the public site actually is

Read-only fetch of `https://zakariaai.netlify.app/` on 30 November 2026 returned:

- Title: **Zakaria AI — Community Concept Preview**.
- Description: independent concept preview for Islamic learning and the Dewsbury community.
- Seven main areas and separate Rida Boys/Girls entries are described as a walkthrough.
- Chat answers are scripted examples.
- Course checkmarks are demonstrations, not pupil records or verified assessments.
- Interactions remain in memory.
- No sign-in, live AI, analytics, server-backed account, live Salah times, announcements, authentication, notifications, eMasjid Live or service integration.
- The page explicitly disclaims official mosque endorsement.
- Metadata includes `noindex,nofollow`.

**Conclusion:** the Netlify site is a separate static concept preview. Its deployment source/commit and relationship to either GitHub repository have not been established in this audit. Do not claim the advanced React app is live there. Do not change Netlify settings or publish a replacement without explicit release approval.

## 3. Advanced candidate contents

The selected candidate includes:

- Seven primary pages: Daily Reflection, Your Journey, Ask Zakaria AI, Explore, How It Works, Community and Start Here.
- 24 total navigation destinations across the navigation groups.
- A feature directory and original-vision register.
- Student Study Hub, Hifz/Alimiyyah/Sanatayn/Arabic pathways, revision tools and a quiet focus timer.
- Daily Deen/reflection, duas, dhikr, Salah tracker, Qur'an reference navigation and Hadith study guidance.
- Zakaria/Rida/community source directories, visitor guidance, community enquiry preparation and community information pages.
- Optional account and saved-conversation UI, private notebook and carefully bounded device-only progress features.
- Source review and privacy/safeguarding guardrails.
- PWA/offline behaviour and performance/accessibility work.
- Separate Tabligh/Da'wah and community pathways rather than making Tabligh the whole product.

A page or navigation entry is not proof that every associated capability is complete. Each feature still needs its own acceptance criteria and evidence.

## 4. Original requirement register

The candidate contains the original 100 tracked requirements and a separate catalogue of 120 proposed extensions.

The last recorded register summary is:

| Register status | Count | Meaning |
|---|---:|---|
| Linked to a page | 71 | A related route/page exists; feature completion is not established |
| Official-source link | 6 | A source link exists; dynamic accuracy or service integration is not established |
| Planned | 23 | No linked page in the register |
| **Original total** | **100** | Original scope |
| Proposed extensions | **120** | Separate backlog; not original shipped features |

Do not present 71/100 as 71% complete. Do not combine the 120 proposed items with the original 100 when reporting delivery progress.

The next audit must give every original requirement a separate status: **implemented and evidenced / partial / link-only / planned / blocked / needs human approval**. Each row must cite the actual component/API/data path and an executable acceptance test or explicitly state that evidence is missing.

## 5. Exact-head engineering evidence

At the exact PR #20 head `4ea6d9a556e5f5fc58beb4b2b2a3b57a48d08a85`, GitHub reported both workflows completed successfully:

- General CI run [44939938384](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/44939938384).
- Real React dependency/build proof run [44939938398](https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/44939938398).

Observed completed steps include:

- Locked dependency installation.
- Offline and mocked safety checks.
- Full Vitest suite.
- Semantic TypeScript typecheck.
- Production Vite/React build.
- Compiled-output audits.
- Chromium browser smoke of the real compiled React build.
- Desktop/mobile guest screenshot capture.
- Disposable PostgreSQL migration and RLS smoke tests.
- Separate static PWA service-worker/offline browser tests.

The Node 22 and Node 24 real React jobs both succeeded.

**Important evidence boundary:** disposable PostgreSQL is not live Supabase Auth/RLS acceptance. Mocked Edge/provider tests are not live AI-provider tests. Static PWA tests are not proof that the deployed Netlify URL serves this React build. The workflows' Netlify draft preview and live staging jobs were skipped. No public deployment or paid provider request is evidenced by these runs.

The candidate's own release-gates document still requires private HTTPS staging, real-account/session/privacy acceptance, qualified Islamic and safeguarding review, current Masjid/Rida fact approval, and explicit owner production authorisation.

## 5. Chat architecture found in the selected baseline

The selected candidate is not merely a static UI. Source inspection confirms an actual server-mediated chat path:

- React `useZakariaChat` uses `liveProvider`; the browser calls the Supabase Edge Function and does not hold the Groq provider secret.
- The Edge Function is `supabase/functions/zakaria-ai-chat/index.ts`. It validates bounded input/history, checks topic scope and privacy/safeguarding gates, applies database-backed provider quotas, and calls Groq server-side when configured.
- The Edge Function uses `VERIFIED_ZAKARIA_KNOWLEDGE` with `rankReviewedChatKnowledge` and injects matching reviewed summaries into the model context. It also checks official local sources, handles current local timetable/event claims conservatively, and uses direct exact-reference retrieval for supported Qur'an and Hadith requests.
- The UI has three response styles: Clear answer, Study together and Prepare for a scholar. Scholar-prep is a question-preparation aid, not a fatwa or a promise of direct scholar access.
- Chat history sharing is opt-in. The hook includes cancellation, retry and safeguards against sending recognised private information.
- In production, an unconfigured provider is supposed to produce an explicit error; scripted demo fallback is development-only.

**What this proves:** the original candidate has a real AI integration architecture, retrieval and safety controls in source, not just a demo response generator.

**What this does not prove:** that the Supabase project and Groq secret are currently configured, deployed, correctly bound to the intended project, or accepted in live staging. The exact-head CI is not a live-provider test. Those facts still require isolated staging inspection and a deliberately approved test.

## 6. Existing knowledge corpus found in the selected baseline

A direct source audit of `supabase/functions/_shared/zakaria-knowledge.ts` found **39 static knowledge records** in the selected PR #20 candidate:

| Category | Records |
|---|---:|
| Zakaria Masjid | 12 |
| Community | 7 |
| Rida | 4 |
| Tabligh | 16 |
| **Total** | **39** |

The source metadata breaks down as 20 `official-zakaria`, 3 `official-rida` and 16 `tabligh` provenance records. The file says the Zakaria public pages were source-reviewed on 22 October 2026, with later records checked on 24 October 2026.

Important limitations:

- The metadata's `approved` and `approvedBy` fields are internal source-review gates. They do **not** establish approval by Zakaria Masjid trustees, Rida leadership or a qualified Islamic scholar. The source-selection code itself explicitly warns that review metadata is not evidence of scholarly or institutional approval.
- The 16 Tabligh records are educational summaries sourced from Tablighi Jamaat websites and selected primary references. They are not official Zakaria Masjid instructions or a local jamaat schedule.
- Three Tabligh records use text references rather than a source URL; their underlying Qur'an/Hadith references and exact wording need independent review.
- The selected corpus does not contain dedicated `islamic`, `quran`, `hadith` or `worship` category records. Three Tabligh records cite Qur'an/Hadith references, but that is not a general Qur'an, Hadith or fiqh knowledge library.
- Static contact, service, school and community records must be rechecked for current accuracy before a public release. They cannot establish current timetable times, availability, fees, appointments or live announcements.

This corrects a potentially misleading inference from the later RC56/RC114 branch: that separate candidate's eight-category library was empty, but **the selected advanced PR #20 baseline does contain the 39 records above**. Do not delete or replace them during recovery. Audit them individually for source freshness, claim accuracy, review authority and retrieval behaviour.

## 7. Known blockers

1. **Deployment mismatch:** the public Netlify URL serves a separate static concept preview; its source/commit and Netlify project configuration have not been identified.
2. **Stale repository documentation:** the candidate branch README still calls v143 the canonical continuation even though the branch includes later v158–v168 work. Update the handoff/readme only after the baseline and branch lineage are formally agreed, so documentation cannot point the next developer at the wrong version.
3. **No authorised production release:** PR #20 remains draft and unmerged; no release approval exists.
3. **Knowledge approval:** all eight reviewed knowledge categories were deliberately empty in the later RC56/RC114 line. The advanced candidate has source safety and review infrastructure, but any corpus content and approval status must be re-audited before use. Never populate it with invented sample material.
4. **Religious and local fact review:** Qur'an text/translation, hadith authenticity, rulings, Tabligh educational material, Masjid services/timetables, Rida admissions and community-service availability need appropriate authoritative source and named human review.
5. **Live service acceptance:** real Supabase accounts, session expiry, account switching, deletion, consent withdrawal, RLS and provider transport need isolated staging acceptance.
6. **Safeguarding:** qualified safeguarding review and documented human escalation are still required before broad community/minor use.
7. **Product acceptance:** passing CI does not replace manual real-device, keyboard, screen-reader and community-user acceptance.

## 8. Audit artefacts created

- [Original 100 acceptance matrix](./ORIGINAL-100-ACCEPTANCE-MATRIX.md): all 100 register entries extracted, with register metadata preserved and acceptance status explicitly set to NOT AUDITED.
- [Native 24-route acceptance matrix](./NATIVE-24-ROUTE-ACCEPTANCE-MATRIX.md): all 24 actual tab destinations mapped to their React implementation and required acceptance checks. Source mapping is not completion evidence.
- [Free local development runbook](./FREE-LOCAL-DEVELOPMENT-RUNBOOK.md): exact no-cost terminal, test, build and local-preview workflow. It explicitly excludes deployment and paid-provider calls.

The source register contains 10 groups of 10 (100 entries), with 71 linked-page, 6 official-source and 23 planned metadata. Within those 100 records, 97 have `recovered` origin and 3 have `proposed` origin. The separate 120-item extension backlog remains separate and is not part of the original-100 acceptance denominator.

## No-cost development and operations policy

**Owner constraint:** no spending is authorised for this project. This applies to the build, testing, hosting, AI, automation, monitoring, design and release process. A free tier is acceptable only while it remains genuinely free; no paid upgrade, trial that converts to billing, top-up, usage-based charge, paid add-on or auto-reload may be enabled.

| Need | No-cost route | Guardrail / fallback |
|---|---|---|
| Source control and review | Existing GitHub repository, branches, pull requests and Issues | Keep work in draft PRs; do not enable paid add-ons. |
| CI and automated tests | Existing GitHub Actions workflows, using available included allowance | Monitor included minutes/concurrency. If quota is unavailable, run the same pinned commands locally and attach logs; never buy minutes. |
| Development environment | Existing local terminal / Node toolchain and the repository lockfile | Use the user's existing Chromebook/Linux environment when online. Do not install paid IDEs or hosted workspaces. |
| Browser testing | Existing Chromium/Chrome and Playwright/Chromium tests where already configured | Use local browser/manual device checks; no paid browser farm. |
| Preview hosting | Existing Netlify free allowance only if account status permits; otherwise Cloudflare Pages free tier or GitHub Pages for a compatible static build | First inspect current account limits and build requirements. No credit purchase, paid plan or automatic billing. If free hosting is unavailable, use a local preview until it is. |
| AI provider | Existing provider only if a genuinely free tier is available, billing is disabled, and hard usage limits can be enforced | Do not rely on a free tier remaining available. No card-backed trial or pay-as-you-go. If no safe free provider exists, keep AI provider disabled and offer a clearly labelled source-grounded offline learning/FAQ mode. |
| Knowledge and retrieval | Curated source files in Git, local deterministic retrieval and the existing Supabase code if its current project allowance is free | No paid vector database, search API or content subscription. Keep sources cited, dated and reviewed. |
| Backend and authentication | Existing Supabase project only while within its free allowance; local mocks for development | Verify actual project billing/usage before using live services. If free allowance is exceeded, disable the dependent feature or provide local guest mode; never trigger paid usage. |
| Automation / browser agents | GitHub API, existing browser/terminal, manual checklists and local scripts | No TinyFish credits, paid agent usage or wallet top-ups. |
| Design and documentation | Existing repository, Markdown, CSS and free local tools | No paid design subscriptions required. |
| Monitoring / analytics | Privacy-preserving logs and manual checks; no external analytics by default | No paid monitoring or tracking SDKs. |
| Domain / public launch | Existing domain only if already paid and current; otherwise a free host subdomain | Do not purchase a domain or renew/add services without explicit permission. |

### Hard cost controls

1. Do not follow any prompt or service suggestion to top up a wallet or start a paid plan.
2. Do not enter payment details or enable auto-reload, auto-upgrade, paid overages or usage-based billing.
3. Before using any hosted API, verify that billing is disabled or a hard zero-cost limit exists. A provider's advertised free tier alone is not enough.
4. Never silently replace a provider with another service that may charge.
5. If a feature cannot operate safely without paid infrastructure, mark it **FREE-TIER BLOCKED** and keep it disabled rather than incur costs.
6. All user-facing limitations must be clear; never label a scripted or offline response as live AI.

## 9. Immediate plan

### Phase A — freeze the baseline
- Keep PR #20 and its ancestry intact.
- Keep RC31/RC114, the newer `Zakaria-AI` repo and `main` as reference lines.
- No cherry-picks or merges until file-level and behaviour-level reconciliation is complete.
- Establish a protected working branch from the exact PR #20 head.

### Phase B — build the evidence matrix
- Extract all 100 original requirements.
- For each, record current component/route, real behaviour, persistence/network boundary, source/authority needs, tests, result and remaining work.
- Separately record the 120 proposed extensions.
- Audit all 24 navigation destinations for actual route rendering and functional acceptance.

### Phase C — deployment reconciliation
- Identify the exact Netlify site ID, linked repository/branch, build settings, deploy commit and rollback target through a read-only account inspection.
- Compare the deployed static files with the candidate build.
- Do not alter site settings, deploy or change the public URL until separately approved.

### Phase D — close product gaps
Prioritise the complete community companion, real source-grounded chat, verified content, student experience, community information, privacy and mobile quality. Avoid cosmetic PR accumulation.

### Phase E — release gates
Run exact-head CI, real-account isolated staging, provider failure/security checks, browser/device/accessibility acceptance, named editorial/safeguarding review and explicit owner release approval.

## 10. Decision

**Use PR #20's v158–v164 advanced React candidate as the recovery baseline for further audit and development. Do not use `main`, the current static Netlify concept preview, or the RC31 route-migration branch as the release baseline.**

This decision identifies the strongest source of truth; it does not certify that the app is complete or ready to launch.
