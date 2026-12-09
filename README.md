# Zakaria AI

**Project:** A digital companion for Zakaria Masjid and its wider community in Dewsbury, with two connected pillars: Islamic learning and personal Deen development, and verified masjid/community information.

> **Release status (9 December 2026): PRIVATE DEVELOPMENT / NOT APPROVED FOR PUBLIC LAUNCH.**
>
> The current integration candidate is tracked on `integration/launch-readiness-baseline-20261209`, based on the v158 study-progress branch. This is not `main`, not a production deployment, and not a release certification. The launch gate and evidence register is [docs/LAUNCH-READINESS-2026-12-09.md](docs/LAUNCH-READINESS-2026-12-09.md).

## Product scope

The intended community pathways are:
- **Masjid** — verified local information, services and announcements.
- **Islamic Learning** — Qur'an, Hadith, foundational learning and guided study.
- **Tabligh & Da'wah** — source-aware learning and outreach resources.
- **Rida Boys & Rida Girls** — age-appropriate learning and community pathways.
- **Community** — useful, verified information for the wider local community.

The React application contains seven primary destinations and a wider set of learning, Deen-practice, student-study, community and source-review experiences. The Student Study Hub includes Hifz, Alimiyyah, Sanatayn and Foundations tracks. Study checkmarks are self-reported practice indicators, not grades, attendance, memorisation verification or religious outcomes.

## Trust and safety rules

- Never invent Qur'an or Hadith wording, references, authenticity grades, scholarly consensus or religious rulings.
- Distinguish verified Zakaria-specific facts from general Islamic information.
- Never invent local prayer times, Jumu'ah details, programmes, contacts, announcements or services.
- Do not claim mosque endorsement, official status or scholar approval without explicit evidence and permission.
- The product is not an Imam, Mufti or substitute for a qualified scholar.
- Escalate questions requiring a fatwa, personal religious judgement, safeguarding intervention or urgent human support.
- Treat AI-provider connectivity, source retrieval and response quality as separate release gates; a successful frontend build does not certify Islamic accuracy.

## Current development and verification

The active development history is distributed across draft pull requests. The v158 study-progress branch includes the v157 app baseline and its preceding product-recovery work; PR #50 adds the portable study-progress backup/restore change on top of the database-recovery branch. Related security PRs #47–#49 are siblings on that same recovery base, not automatically included in PR #50. Draft PR #52 combines those security changes on top of the v158 baseline. Draft PR #53 stacks on #52 and adds a 90-day expiry for official Zakaria/Rida source reviews, offline AI quality-contract tests and a wider AI trust architecture. Both remain unmerged; the new suites have not yet executed in repository CI. PR #21 and the RC101–RC125 feature chain are separate lineages and must be reconciled deliberately rather than merged by name or version number.

The main branch README is retained as historical prototype documentation. It is not a reliable representation of the newest development branch. No draft PR is treated as merged or released merely because its branch exists.

### Useful commands

Use Node.js 22.12+ (22.x), 24.x or a supported newer LTS compatible with the lockfile.

```bash
npm ci
npm run doctor
npm run verify:local
npm test
npm run typecheck
npm run build
npm run verify:dist
npm run smoke:browser
npm run verify:release
```

- `npm run doctor` reports local prerequisites without installing packages or contacting services.
- `npm run verify:local` runs dependency-free offline, syntax and secret-hygiene checks.
- `npm run verify:release` runs offline gates first, then the full Vitest/typecheck/build/distribution gates if the required dependencies are installed. A blocked result is not a pass.
- Run the real browser checks against the compiled build; source-only assertions are not a substitute.

## AI quality and trust

See [the AI quality and trust architecture](docs/AI-QUALITY-AND-TRUST-2026-12-09.md) for the answer-evidence contract, source freshness, prompt-injection controls, multilingual quality, learning, memory, youth safeguarding, feedback and evaluation programme. PR #53 contains the corresponding source freshness gate and offline deterministic checks; these tests are authored but not yet executed.

## Before any launch

The application must pass the evidence-based release gates in [the launch-readiness register](docs/LAUNCH-READINESS-2026-12-09.md). Public launch additionally requires qualified Islamic-content review, safeguarding/privacy review, verified local information, any necessary Zakaria Masjid permission, operational support and explicit owner approval.

**Do not deploy this development branch to production or use it with real community/member data.**

---

# Historical development handoff record

**Current source baseline:** v157 — opt-in, device-only persistence for the 12 Student Study Hub checkmarks. See [RELEASE-v157.md](RELEASE-v157.md).

**Latest development draft:** v158 — portable study progress backup and restore, tracked in [PR #50](https://github.com/patelumair07-del/Zakaria-AI-Bolt/pull/50). The draft adds a strict, versioned JSON export/import flow for those 12 checkmarks and clears private in-session state on account switches, and invalidates delayed backup-file reads across account changes, page exit/BFCache restoration and component unmount. It is not merged or deployed.

## Current verification boundary

- The v158 backup helper passed 21/21 runtime checks in an isolated Node 22.16 harness using a minimal progress-storage dependency stub. A separate isolated harness ran 13/13 checks against a copy of the progress-storage module, covering account partitions, consent withdrawal, validation and storage failures. These are copied-helper harnesses, not the repository Vitest run. A strict TypeScript no-emit check of the isolated backup-helper harness also passed.
- The repository's 58-check v158 smoke suite is included in `npm run verify:offline`, exposed as `npm run smoke:v158-study-progress-backup`, and explicitly run by the main GitHub Actions workflow. Repository execution is still unverified because the latest CI jobs returned no step data or downloadable logs. The 31-test Vitest suite (15 backup-format/restore tests, 12 device-storage tests and 4 page-lifecycle tests) is included in `npm test`, but has not yet run.
- Current GitHub Actions attempts fail before recording job steps; the failed jobs expose empty step lists and no downloadable logs. This does not establish whether the application tests or build pass.
- Full repository Vitest, application typecheck/build, Chromium file-picker/download interaction, live Supabase/Groq and public deployment remain unverified.
- No production deployment, database migration, provider activation or merge is authorised by this draft.

The release notes below v139 are historical handoffs. They are retained for provenance, not as the current build instructions or current source baseline.

---

## Historical handoff notes (v139 and earlier)

## Previous handoff: Zakaria AI v139 — 31 October 2026

Single parent: v138. This release makes the private staging Groq canary **explicitly opt-in**, pins the expected Supabase project, and prevents false technical-staging success when the paid canary was skipped. Code gates passed locally but the REAL npm install, React build, live Supabase and Groq remain unverified. Start with [RELEASE-v139.md](RELEASE-v139.md) and [v139 GitHub/staging instructions](V139-GITHUB-AND-STAGING-RUNBOOK.md). IP 99.2% and PLR 55.5% are historical planning estimates only. All seven branded pages and previous Islamic-only/privacy protections are retained.

---

## Latest canonical continuation: Zakaria AI v138 (31 October 2026)

**Exact parent:** v137 canonical. The private staging canary now requires the deployed Islamic-only Edge Function to refuse a plainly worldly question **before** requesting one approved paid Groq response to a benign wudu question. It fails closed on wrong modes, unsafe HTTP headers, malformed or oversized content, unrelated output, and citation-safety fallbacks. The original mocked Edge runtime now also verifies this no-provider-spend ordering. No UI/branding, login, account deletion or Islamic source guardrails have been relaxed. See `RELEASE-v138.md` and `docs/V138-TWO-PHASE-LIVE-STAGING.md`.

**Honest release state:** 303/303 dependency-free suites passed, but npm installation and the real React/Vitest build are STILL blocked by local registry DNS/cache; live Supabase and Groq are NOT tested. IP 99.2% and PLR 55.5% remain subjective historical planning estimates. **Do not publish or claim production readiness.**

---

## Current canonical continuation — v137 (31 October 2026)

Security fix: reject multi-hop/spoofable X-Forwarded-For chains in shared Edge rate-limit IP parsing; 302/302 offline suites passed, real build and cloud services unverified. See [RELEASE-v137.md](RELEASE-v137.md) and [gateway staging gate](docs/V137-TRUSTED-GATEWAY-STAGING-GATE.md). Keep source lineage v136 → v137; no production deployment.

---

## Current canonical source: Zakaria AI v136 — proxy identity safety and real-build test repair (31 October 2026)

This is the direct successor to the full v135 source. v136 fixes outdated real Vitest assertions that trusted forwarded IP headers without gateway opt-in, normalizes and validates IPv4/IPv6 identifiers before the shared database rate limit, and aligns the legacy test helper with the real fail-closed Edge implementation. The new 22-check regression is in npm scripts and GitHub CI. All 301 dependency-free suites passed, but full npm install/React compilation, live Supabase/Groq, actual proxy-header overwrite and public deployment remain **UNVERIFIED**. The offline static website remains a preview, not a connected chat service. Read RELEASE-v136.md and docs/V136-NEXT-REAL-BUILD.md.

---

## Canonical v135 — real React/build blocker evidence (31 October 2026)

Build from this single v135 source; prior v134 and v128–v133 archives are historical. A contradictory TypeScript loading-status comparison was removed, original-code Edge integration now includes trust-proxy fail-closed cases, and GitHub's real React build matrix uploads safe failure-stage evidence even if npm/TS/Vite fails. Full npm install, live Supabase and Groq are **not** verified in this isolated environment. See [RELEASE-v135.md](RELEASE-v135.md) and [the real-stack runbook](docs/V135-REAL-UNBLOCK-RUNBOOK.md). Do not treat the separate static website as a connected AI app.

---

## Canonical development handoff: Zakaria AI v134 (31 October 2026)

**Sole parent:** v133 complete source. v134 fixes the `npm ping` false-block dependency installer and adds an opt-in, GitHub-hosted Node 22/24 real React build workflow under `.github/workflows/zakaria-real-react-build.yml`. It does not make the existing offline preview a connected chatbot. No real Supabase, Groq, Vitest or Vite production build was completed in this network-blocked environment. Read [v134 release notes](RELEASE-v134.md) and [real npm/React unblock instructions](docs/V134-NPM-REAL-BUILD-RUNBOOK.md). Preserve all existing seven full-page routes, security fixes and Islamic-only safeguards.

---

## Current canonical handoff: Zakaria AI v133 (31 October 2026)

**Exact parent:** `Zakaria-AI-v132-COMPLETE-SOURCE.zip`. v133 prioritises React ↔ Supabase Edge ↔ Groq connection correctness. A full 11-case offline test executes the real client and Edge handler with mocked database/provider. Public Supabase keys use `apikey` only, Groq response parsing rejects explicitly incomplete replies and unexpected content types, and stale Vitest public-key fixtures were corrected. **The compiled React build, live Supabase and real Groq remain unverified because locked npm dependencies and staging credentials are unavailable in this environment.** See `RELEASE-v133.md` and `docs/V133-REACT-SUPABASE-GROQ-RUNBOOK.md`.

---

## Current canonical handoff: Zakaria AI v132 (30 October 2026)

**Exact parent:** `Zakaria-AI-v131-COMPLETE-SOURCE.zip` (unified v129 lineage); no older fork, no real secrets or live data. v132 upgrades the standalone offline Explore page with a private, editable source-review checklist and honest export safety, improves unique navigation CTAs in the React mastheads and standalone preview, and corrects dark-mode/scroll/mobile visual findings. Historical project-planning IP stays 99.2% and PLR 55.5%, neither a certified percentage. **Live React, Supabase and Groq remain unverified; the preview is not a working chatbot.** See `RELEASE-v132.md`.

---

## Current canonical handoff — v131 (30 October 2026)

**Single source of truth:** `Zakaria-AI-v131-COMPLETE-SOURCE.zip` (exact parent: v130 merged canonical). v131 adds server-aligned bounded optional chat-history transport and bounded saved-conversation imports, backed by 47 focused mocked-network checks. It preserves v129's seven-page editorial redesign, private reflection opt-in, account recovery/deletion protection, strict Islamic-only topic policy, and offline static preview. **296/296 offline suites passed; no full React build, live Groq/Supabase or public deployment was verified.** User-tracked historical implementation estimate restored to **99.2%** from v128 editorial records; PLR stays **55.5%**. Both percentages are planning estimates, not technical certifications. See [RELEASE-v131.md](RELEASE-v131.md) and [docs/PROGRESS-v131.md](docs/PROGRESS-v131.md).

---

## Canonical Zakaria AI v130 handoff (30 October 2026)

**Sole source:** v129 merged security+editorial release. New read-only staging-readiness inventory, 25-second bounded *real* Chromium offline PWA gate, and 50 focused release-truth checks. Seven full pages, account security, Islamic-only policy and static v129 offline design are unchanged. **Not deployed, live, or approved for member data.** Full evidence in [RELEASE-v130.md](RELEASE-v130.md) and [progress scorecard](docs/PROGRESS-v130.md). Continue solely from `Zakaria-AI-v130-COMPLETE-SOURCE.zip`.

---

## Zakaria AI v129 — merged security and editorial source (30 October 2026)

**Canonical continuation:** the *later* security v128 `Zakaria-AI-v128-COMPLETE-SOURCE.zip` was used as the base. The separate editorial v128 `Zakaria-AI-v128-ALL-IN-ONE.zip` supplied page mastheads, seven rich learning pages, shared static redesign and opt-in reflection storage. Account API and late sign-out/reset/delete account-generation protections are retained from the security base. The two v128 release notes are preserved as labelled historical branch records in `docs/`. This archive becomes the only source for future edits.

Both the React and static websites preserve seven primary pages and the independent Islamic-only purpose. **The HTML and installable static PWA are offline learning previews, NOT functional AI, auth, prayer-time, live announcement, or mosque-operated services.** See `RELEASE-v129.md` for exact evidence and release blockers. No production rollout or registrar action has occurred. `zakaria.ai` remains a preferred but unverified domain.

Security: account recovery must confirm the returned Supabase user UUID; a late password reset or sign-out cannot erase another account's browser session. Private reflections in the separate practice tools remain temporary unless the user explicitly opts to save unencrypted text locally. The page now restores keyboard skip links, focus, and question-download invalidation in the redesigned static preview.

Run `npm run verify:offline`, `npm run smoke:v129-merge`, `npm run smoke:v129-visual`, `npm run smoke:v118-installable-chromium`, `npm run scan:secrets` and `npm run syntax:scan`. The *real* React app still requires `npm ci && npm run typecheck && npm test && npm run build && npm run verify:dist` and disposable Supabase/Groq/HTTPS staging reviews. Passing offline assertions does not certify production use.

---

> **v124 canonical:** 100 executable release checks, 37 separately described source/UX/build-validation changes, and verified standalone Chromium preview. This is not a live AI or approved production launch. See [RELEASE-v124.md](RELEASE-v124.md).

> **v123 canonical update (2026-10-30):** Adds Netlify draft-only `--no-build` safety and a fail-closed HTTPS **post-deployment** fingerprint and security-header verification. The static site bytes remain unchanged from v122; see [RELEASE-v123.md](RELEASE-v123.md) and [draft launch verification](docs/V123-DRAFT-LAUNCH-VERIFICATION.md). No live hosting, React build, real PostgreSQL, or live AI integration is implied.

> **v115 privacy/navigation update:** Temporary reflection and chat state now clears when leaving the document and on browser Back/Forward-cache restoration. This does not affect switching between the seven in-app pages. In-app page changes also focus the main content for keyboard and screen-reader users. `npm run smoke:v115-page-lifecycle` runs the dedicated mocked lifecycle tests. Full React build and private HTTPS staging remain unverified.

## Current canonical handoff: Zakaria AI v111 (29 October 2026)

**Exact parent:** `Zakaria-AI-v110-canonical-from-v109.zip`, itself based on Claude's v108 merge. **This is the only branch to continue from.** The seven named main tabs, original forest-green/cream/gold design, approved-source boundaries, safeguarding fixtures, recent-login guard, and shared deletion rate limit are preserved.

**v111 addition:** A safe *manual, opt-in* read-only Supabase staging reauthentication check (`npm run verify:staging:reauth`). It compares a freshly authenticated test-user JWT against an older refreshed JWT from the same disposable staging user, verifies both remotely with the Auth `GET /auth/v1/user` endpoint, and refuses incorrect tokens and unsafe hosts. Mocked 58-check coverage is in `npm run verify:offline` and CI. **No real staging tokens or account deletion were used in this handoff.** See [RELEASE-v111.md](RELEASE-v111.md) and [staging setup](docs/READ-ONLY-STAGING-REAUTH-v111.md).

**Current evidence:** 270/270 dependency-free suites passed (105,005,431 repeated and unique assertions combined); source syntax, secret and release checks passed. A locked React build, real Supabase Auth and PostgreSQL, real Groq, privacy retention and qualified Deen-content reviews remain unverified. `npm ci --offline` cannot retrieve `yallist@3.1.1`. **Private development/review only; not approved for public deployment or use with real personal data.**

---

## Historical canonical handoff: Zakaria AI v109 (29 October 2026)

**Exact parent:** user-supplied `Zakaria-AI-v108-claude.zip`. Claude's v107 safeguarding and v108 account-deletion protections are preserved. This iteration corrects account-deletion/data-retention statements, adds dated official-source contact information to Community, preserves the seven Zakaria-branded main pages, and adds source and retention checks. **Not publicly deployed or approved for live personal data.** See [RELEASE-v109.md](RELEASE-v109.md) and [facts and retention register](docs/FACTS-AND-RETENTION-v109.md). Historical note: superseded by v110 and then v111 canonical archives.

---

## Zakaria AI v106 — account deletion browser security (29 October 2026)

The **seven primary pages** and green, cream and gold design remain unchanged. The authenticated account-deletion Edge Function now uses the exact same strict browser-origin allowlist as the chat endpoint (`ZAKARIA_AI_ALLOWED_ORIGINS`), with no wildcard CORS. A browser request from an unapproved origin receives HTTP 403 before the bearer token is inspected or Supabase Auth is contacted; a direct server client with no Origin still needs a valid user bearer token.

Local verification includes **40 direct mocked Edge-handler checks** and **12 mocked staging preflight checks**. The staging canary performs `OPTIONS` only; it does **not** submit a deletion request. CI and the manual `verify:staging` script run this harmless test before any paid chat provider canary.

**Not verified:** deployed account deletion, real auth credentials, full React/Vite build, live PostgreSQL/RLS, or mosque content endorsement. Deploy to private staging and independently verify before public use.

# Zakaria AI v105 — Private reflection continuity and local export

This version keeps the exact **seven primary pages** and the original forest-green, gold and cream identity. Private reflection drafts now survive movement between pages in the *current browser tab memory only*. Refreshing, closing, or changing accounts clears them. Copy and `.txt` download remain explicit actions; downloaded files are unencrypted. No reflection content is uploaded or automatically stored.

**Development status:** not approved for public launch. Dependencies must be installed in a network-connected Node 22 environment, then `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run verify:dist` must pass. Do not use the offline assertion total as evidence of a live deployment.

See `RELEASE-v105.md` for verification and remaining blockers.

---

> **Latest development handoff (v102, 29 October 2026):** See [RELEASE-v102.md](RELEASE-v102.md) and [docs/V102-MOBILE-NAV-QA.md](docs/V102-MOBILE-NAV-QA.md). The 24-page app now has a dedicated responsive mobile navigation and updated Home/Chat browser smoke gates. Production build and hosted verification remain blocked; do not treat this ZIP as a deployed website.

# Zakaria AI v100 navigation update

The application now has **18 independent full-page tabs**, grouped in six navigation categories, with a feature directory on Home. See [docs/V100-FULL-PAGE-TABS.md](docs/V100-FULL-PAGE-TABS.md) and [RELEASE-v100.md](RELEASE-v100.md) for migration notes, browser testing requirements and limitations. Public launch remains blocked pending real compiled UI/deployment and scholarly review.

## Current handoff: v92 (29 October 2026)

This full-source package includes the v92 browser privacy refusal and no-network direct-provider tests. See `docs/PROJECT-PROGRESS-v92.md` and `RELEASE-v92.md` for the current evidence and limits. **Implementation 91.5%; verified launch readiness 52.0%.** No production build or staging/scholarly/privacy sign-off has passed. Older v71 and v91 references below are historical.

> **Latest development handoff: v91 (29 October 2026).** Added shared browser/server privacy checks for chat, blocked recognised private current messages before upstream providers and sources, and omitted recognised private historical turns before leaving the browser (with an independent server backstop). All 105 dependency-free suites passed; build, live database/provider integration and scholarly review remain blocked. **Estimated implementation: 91.0%; production launch readiness: 52.0%**. See [progress report](docs/PROJECT-PROGRESS-v91.md) and [release handoff](docs/RELEASE-v91.md). **Not approved for public launch.**

> **Latest development handoff: v90 (29 October 2026).** Untrusted browser chat history is quarantined as low-priority JSON; external Qur'an and mosque website text is no longer placed in the model's system prompt; request uploads have strict byte/UTF-8/time limits. **Estimated implementation: 90.5%; verified production launch readiness: 52.0%.** See [progress and evidence](docs/PROJECT-PROGRESS-v90.md) and [reviewer handoff](docs/RELEASE-v90.md). **Development source only; NOT authorised for public launch.**

> **Latest development handoff: v89 (29 October 2026).** Better exact-source routing, explicit mixed Qur'an/hadith request handling, conservative topic-only quotation refusals and fewer unrelated live mosque-data fetches. **Estimated implementation: 90.0%; verified launch readiness: 52.0%.** See [progress and evidence](docs/PROJECT-PROGRESS-v89.md) and [reviewer handoff](docs/RELEASE-v89.md). **Development source only; NOT authorised for public launch.**

> **Latest handoff: v87 (29 October 2026).** See [v87 progress and remaining blockers](docs/PROJECT-PROGRESS-v87.md) and [release checklist](docs/RELEASE-v87.md). Not approved for production deployment.

> **Latest internal development snapshot (v85):** 50 topic-specific Deen activity guides, optional encrypted local activity backups, and unverified question drafts for scholars. See [v85 progress and launch blockers](docs/PROJECT-PROGRESS-v85.md). **Not authorised for public launch.**

> **Latest iteration v82 (28 Oct 2026):** Private "Check before you share" source-review desk, offline surah-number study cards, cached-timetable timestamp honesty, Friday Jumu’ah safeguards and in-page freshness rechecks. Implementation estimate **86.0%**, evidenced production readiness estimate **52.0%**; **NOT approved for public launch**. See `docs/PROJECT-PROGRESS-v82.md`.

## v81: Private Salah tracker and saved-chat preview safeguards (28 October 2026)

- New **opt-in, account-separated, local-only seven-day Salah record** for Fajr, Dhuhr, Asr, Maghrib and Isha. This is a self-chosen checkmark log, **not** a mosque timetable, a missed-prayer judgment or scholarly certification. Old dates are ignored by the parser and pruned on subsequent app use; JavaScript localStorage cannot guarantee automatic deletion if someone never revisits.
- New **encrypted import/export** of selected checkmarks via AES-256-GCM + PBKDF2-SHA256. Requires a password of at least 12 characters. Exported files remain on the user's device and are not automatically deleted when browser data is cleared. Tracking is disabled by default; browser data is **not encrypted at rest** and may be accessible on shared devices.
- Saved-chat archive preview now invalidates in-progress decryption on tab hide/pagehide, account switch, newer operation, and component cleanup. React StrictMode effect replays are handled.
- New 114 focused offline tests (67 Salah/date/privacy + 22 archive-race + 25 encrypted backups), and a separate 15-check real Chromium compiled-engine test. **These do not prove the compiled React app works.**
- Current release score estimates: **84.0% implementation**, **51.0% production readiness**; see `docs/PROJECT-PROGRESS-v81.md`. These are estimates, not certification.
- Pending critical release gates: `npm ci` / full Vite+Vitest+React browser build, disposable PostgreSQL migration execution, deployed private staging + Supabase integration, upstream mosque data approval, and expert religious/safeguarding/privacy review.

# Zakaria AI — v79 development continuation (28 October 2026)

**Source release only; NOT production approved or deployed.** Latest verified work adds an age-category restriction at the PostgreSQL Auth insertion/metadata-update layer, and a mandatory compiled-bundle safety audit used after the Vite build in CI. See `docs/PROJECT-PROGRESS-v79.md` and `docs/V79-RELEASE-HANDOFF.md`. **81.7% estimated implementation, 50.0% estimated launch readiness.** Public registration remains on hold pending age assurance, privacy and safeguarding review; self-attested age metadata alone does not verify real age. The last full Vitest/Vite build and actual PostgreSQL migration tests are BLOCKED here by missing npm dependencies and database services.

---

> **Latest verified source snapshot (v78, 28 October 2026):** estimated implementation **80.8%**, production readiness **50.0%**, targets **100% each**. Added end-to-end compiled asset integrity checks to the staging release gate (real local HTTP + gzip tests, no live staging deployment). Offline **10,001,755/10,001,755 checks across 88 suites** passed. The compiled React production build and real Supabase/PostgreSQL tests remain **BLOCKED / NOT RUN**. See [`docs/PROJECT-PROGRESS-v78.md`](docs/PROJECT-PROGRESS-v78.md).

> **Latest verification (v77, 28 October 2026):** Implementation estimate **80.2%**, production readiness estimate **50.0%**, goal **100% each**. Offline **10,001,728/10,001,728** assertions across **87** suites. Added bounded stored-session validation, production host security headers, opt-in deployed-app preflight and corrected clean-runner CI order. **Not publicly launch-ready**: the full React build, staging database, live Supabase and independent faith/owner review remain unverified. See `docs/PROJECT-PROGRESS-v77.md`.

> **Latest development snapshot: v76 (28 October 2026).** Source implementation estimate **79.0%**, production readiness **49.0%**. The stricter timetable source contract and simulated HTTP tests pass, but the compiled app, staging Supabase and independent religious/community review are **not verified**. See `docs/PROJECT-PROGRESS-v76.md`.

> **v74 recoverable-source update (28 Oct 2026)**: this ZIP was rebuilt from the latest complete accessible v72 ZIP, because a full v73 archive was not recoverable here. Encrypted personal backups, a locally locked chat-archive preview, and London DST-correct prayer countdowns have been added and tested. **Implementation estimate: 76.6% (audited source); production readiness: 49%; goal: 100% / 100%.** Previous in-progress v73's 78.3% estimate cannot be claimed for an unrecovered code archive. **10,001,571/10,001,571** dependency-free checks across **79 suites** passed. Chromium passed 11/11 checks for the standalone legacy HTML demo, **not** the compiled React app. `npm ci`/production build and live services remain blocked. See [v74 evidence](docs/PROJECT-PROGRESS-v74.md).

> **Current v72 development status (27 October 2026): 76.1% estimated implementation and 49.0% proven launch readiness.** Targets: 100% for both. **Not ready for public launch.** See [v72 progress](docs/PROJECT-PROGRESS-v72.md) and [v72 handoff](docs/V72-RELEASE-HANDOFF.md).

> **New in v72:** Bounded REST JSON for account/review/conversation/alert responses; source-endpoint-tied, date-checked timetable snapshots; transparent "not independently certified" labels; 10,001,500/10,001,500 dependency-free assertions in 76 suites. Full compiled browser, React build, Supabase, PostgreSQL and independent mosque/religious review remain unverified.

> **Current v71 development status (27 October 2026): 75.4% implementation estimate, 49.0% production launch readiness.** Both ultimate targets are **100%**. These are transparent planning estimates, not a proof of independent Islamic or security approval. See [`docs/PROJECT-PROGRESS-v71.md`](docs/PROJECT-PROGRESS-v71.md) for the weighted breakdown and outstanding production gates.

> **New in v71:** Safer browser account switching and saved-chat JSON export, per-account study notebooks, source-unavailable prayer/event replies in English and Urdu, a 20-chat server-side SQL quota migration, provider/safeguarding transport hardening, bounded source parsing, improved service-worker caching and 10,001,478/10,001,478 dependency-free checks across 75 suites. **Real React/Vite build, Supabase and PostgreSQL integration tests are still blocked and have NOT been marked as passed.** See [`REVIEW-READINESS.md`](REVIEW-READINESS.md).

# Zakaria AI

A mobile-first web app for the Zakaria Masjid community in Dewsbury, West Yorkshire.

## What this is

Zakaria AI is a **digital companion concept** — a prototype that provides a calm, welcoming interface for community members to ask questions and explore five community pathways.

**Current stage:** Prototype UI with a live-provider integration path in the code. The ZIP alone does not prove that a Supabase project or provider is deployed/configured. The app calls a Supabase Edge Function, which can call Groq when secrets and database rate limiting are configured. Qur’an lookup uses alquran.cloud for explicit verse references; this is source retrieval, not scholarly verification.

### Standalone website preview — v26

`Zakaria-AI-Website-Preview.html` is a separate, self-contained design demo; it is not the React/Vite production app and does not connect to the AI provider, accounts, prayer timetable or mosque data. It now has punctuation-normalised pathway search, a real no-results state, a fail-closed demo reply for unknown/non-Deen prompts, an explicit Qur’an-source safety example, a skip-to-content link and improved focus behaviour. See `docs/WEBSITE-BROWSER-QA-v26.md` and `docs/WHAT-NEEDS-ADDING-v26.md`. Its local demo progress resets on refresh and no chat is sent or saved.

## Features

- **Homepage** with the tagline "A place to begin" and subtitle "Your companion for the Zakaria community"
- **Daily Deen** section with a rotating Qur’an verse and hadith, paraphrased meaning, explanation, source links, and age-group-specific reflection
- **Dua of the Day** with 36 source-linked Qur’anic duas, Arabic, transliteration, concise meaning/context, daily rotation, search/category browsing, favourites, local read-today history and streak, copy controls, and previous/next exploration; preferences stay in browser storage
- **Age-aware learning** with six configurable audience groups (kids, teens, youth, adults, middle-aged, elderly); age category guides presentation but never changes Islamic evidence or rulings
- **Chat input** with send button, example prompts, message bubbles, loading indicators, and error states
- **Three Deen learning modes**: Clear Answer, Study Together, and Prepare for a Scholar; the selected style changes the server-side response instructions but never bypasses safety or scholarly escalation
- **Islamic-first response approach**: accessible terminology, adab and practical reflection when relevant, with transparent uncertainty and no forced or fabricated citations
- **Five interactive pathway cards:** Masjid, Islamic Learning, Da'wah & Tabligh, Rida Boys & Rida Girls, Community
- **Private Deen practice tools:** dhikr counter, daily checklist and reflection stay in browser storage; versioned JSON backup/restore has a preview, strict validation and explicit confirmation, and a clear-all action. Backup files can contain sensitive reflections and must be kept private.
- **First-visit guide** with expandable advice on prayer/wudu, women and families, accessibility, Friday visits and parking; all building-specific details are explicitly marked unverified until approved local sources are added
- **Navigation:** Home, Explore, and About sections
- **About section** with safety commitments
- **Green-and-cream design** with rounded cards, subtle shadows, and generous spacing

## How the chat works

The chat first calls the live provider (`src/zakaria-ai/provider/live.ts`) through the Supabase Edge Function, including the required public `apikey` and bearer headers. The user may select a Deen learning mode for how a safe, in-scope answer is presented. This preference is sent as a validated enum; it is not an authority level, does not change evidence standards, and is not sent for ambiguous safeguarding-classifier checks. A trailing slash on the configured Supabase URL is normalized. It falls back to clearly labelled demo mode only when the backend explicitly reports that the provider is not configured; it rechecks live availability on each new turn rather than permanently pinning a session to demo mode. Network/provider failures are shown as errors rather than being disguised as AI answers. The chat hook also guards against duplicate retries and stale responses after clearing a conversation.

See `docs/DEEN-LEARNING-MODES.md` for the new learning-style feature and `docs/PRODUCT-DIFFERENTIATORS.md` for the product principles that make Zakaria AI purpose-built rather than a general-purpose chatbot.

## Safety commitments

- Zakaria AI is not an Imam, Mufti, scholar, or human
- It is not officially endorsed by Zakaria Masjid
- It never invents local prayer times, Jumu'ah times, announcements, programmes, contacts, or services
- It never fabricates Qur'an verses, hadith, quotations, or religious rulings
- It distinguishes verified official Zakaria information from general Islamic information
- It is deliberately limited to Islam, the Deen, Islamic practice/ethics/history, and verified Zakaria community information; unrelated worldly requests are refused by a shared frontend/server topic gate (see `docs/ISLAMIC-ONLY-SCOPE.md`)
- If verified local information is unavailable, it says so plainly
- For religious rulings or scholarly judgement, it refers to a qualified scholar

## Project structure

```
src/
├── App.tsx                      # Main app — layout and navigation
├── main.tsx                     # Entry point
├── styles/global.css            # Green-and-cream design system
├── components/
│   ├── VisitorGuide.tsx           # General visit guidance; local facilities remain unverified
│   ├── Header.tsx               # Sticky header with nav
│   ├── Hero.tsx                 # Hero section with heading
│   ├── ChatSection.tsx          # Chat input, messages, examples, explicit review submission
│   ├── ReviewerQueue.tsx        # Membership-gated proposal review and append-only decisions
│   ├── Pathways.tsx             # Five pathway cards + detail panel
│   ├── About.tsx                # About section with safety commitments
│   ├── Footer.tsx               # Footer with disclaimer
│   └── icons.tsx                # SVG icon components
├── features/chat/
│   ├── answer-mode.ts             # Validated Deen learning-mode choices
│   ├── types.ts                 # Chat message types
│   ├── demo-responses.ts        # Demo response generator (replaceable)
│   └── use-zakaria-chat.ts      # Chat state management hook
├── data/
│   └── pathways.ts              # Pathway card data and example prompts
├── features/saved-conversations-api.ts # Explicit account-scoped saved chat operations
└── zakaria-ai/
    ├── instructions.ts           # System instructions (identity + safety rules)
    └── knowledge/
        ├── types.ts              # Knowledge document types
        ├── retrieval.ts          # Relevance-ranked, provenance-checked retrieval
        ├── zakaria/index.ts      # official Zakaria records
        ├── community/index.ts    # official community/outreach records
        ├── islamic/index.ts      # Islamic module (empty)
        └── tabligh/index.ts      # Tabligh learning module (empty)

supabase/functions/_shared/zakaria-knowledge.ts # Shared source records for frontend + edge AI
```

## Mosque-service assistant behaviour

The chatbot now has a service-desk style prompt and starter questions for prayer/Jumu’ah information, learning and children’s classes, youth activities, Nikah and funeral enquiries, accessibility, volunteering, donations, and community support. It is designed to give practical next steps when official local information is not available, while avoiding made-up times, contact details, fees, or claims that a service exists. It also tells users not to share unnecessary sensitive details in chat.

**Important:** the project now includes a small source-reviewed knowledge base from public pages on the official Zakaria Masjid website. It is not an official mosque service or an endorsement by the mosque. The AI can retrieve these static summaries for relevant questions, but it does not yet have live prayer-time data, announcements, confirmed current class schedules, bookings, donations, or staff handoff. Dynamic details must be checked live and must never be guessed. See `docs/KNOWLEDGE-BASE-SOURCES.md` for source links and refresh rules.

## Answer-review workflow (v54)

Signed-in users can explicitly submit a concern report to a private review queue and see their own report history and latest decision. Appointed reviewers can inspect proposals and record an editorial follow-up decision; they cannot decide their own proposals. The database limits each authenticated account to eight submissions per hour using a per-user advisory lock to avoid concurrent-request races. The migration (`supabase/migrations/20261026110000_add_answer_review_workflow.sql`) has not been applied to a live project. Reviewer membership must be granted separately by a trusted administrator. Review decisions are append-only audit events and never publish content, modify the live answer, or update the knowledge base. See `docs/REVIEW-WORKFLOW-v54.md` and `Zakaria-AI-v54-Release-Readiness.md`. The workflow still needs real disposable Supabase/PostgreSQL execution, auth/RLS isolation tests, browser and accessibility review, and appropriate human governance before use for real community feedback.

## What remains to be connected

1. **Configuration and deployment verification** — Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the frontend. Configure the Supabase Edge Function secrets `ZAKARIA_AI_PROVIDER_KEY` (Groq API key) and optionally `ZAKARIA_AI_MODEL`. The function also requires `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and the included rate-limit database migration/RPC. Do not put provider or service-role secrets in frontend variables.
2. **Rate-limit verification** — This version fails closed with HTTP 503 if database-backed rate limiting is missing or errors. That protects provider quota but means chat will not run until the database RPC is working. Before public launch, verify that the deployed edge proxy overwrites `x-forwarded-for`/`x-real-ip`; the code currently relies on those headers for client identification.
3. **Knowledge base** — The first Zakaria/community records are source-linked in `supabase/functions/_shared/zakaria-knowledge.ts` and are shared by the frontend retrieval module and chat edge function. Review `docs/KNOWLEDGE-BASE-SOURCES.md`; refresh sources at least every 90 days, keep dynamic schedules out of static records, and do not ingest eMasjid Live recordings without permission. General Islamic, Qur'an, Hadith and Tabligh teaching modules still need separately reviewed content; the Rida entry is only a directory listing, not detailed school guidance.
4. **Persistence and accounts** — Chat history remains browser-session state unless the signed-in user explicitly saves a conversation. The account panel now supports age-category-aware profiles and saving, loading, and deleting individual saved conversations through Supabase PostgREST with user-scoped RLS. The UI shows up to 20 saved conversations and each saved record is limited to 100 messages; loaded messages and Qur’an source URLs are validated before use. The profile/saved-conversation migration remains unapplied, and this flow has not been tested against a configured Supabase project. Password-reset email and recovery flows plus a server-side account-deletion function and typed-confirmation UI are now included in source, but none has been end-to-end tested against a configured Supabase project. Password-reset email delivery requires the app origin to be allowlisted in Supabase Auth; deletion requires server secrets, JWT verification, and the reviewed profile/saved-chat migration. Do not use real personal data until auth/RLS, session handling, the in-app privacy disclosure, full privacy policy, and deletion controls have been reviewed.

## Development

```bash
npm ci                  # Install exactly from package-lock.json
npm run verify:offline  # Run all registered dependency-free source-safety/mock suites
npm run scan:secrets    # Heuristic scan for accidental secrets / real .env files
npm run syntax:scan     # Syntax-check TypeScript/TSX files
npm run dev             # Start dev server
npm run typecheck       # Full semantic TypeScript check
npm test                # Run Vitest suite
npm run build           # Type-check and build for production
```

## Tech stack

- React 18 + TypeScript
- Vite 6
- Runtime dependencies: React and React DOM. Development/test tooling includes TypeScript, Vite, the React Vite plugin, and Vitest.


## Live Zakaria source checks

The Supabase Edge Function now checks the official Zakaria Masjid homepage when a user asks for prayer times. It only passes times to the model if it can parse a complete prayer table dated for the current `Europe/London` day. If the official page changes layout, is stale, or cannot be reached, the function tells the model that the times could not be verified and does not fall back to guessed times.

Questions about events/announcements trigger a live fetch of the official events page. At the current review, the page exposes a shortcode placeholder rather than readable event entries, so the assistant reports that limitation and points to the official page instead of claiming there are no events. A structured event feed is still needed before specific event dates and titles can be safely shown in chat.

**Deployment note:** these changes are source code only. Deploy the updated `zakaria-ai-chat` Supabase Edge Function before the live chat can use the new source checks. Validate the parser against the actual deployed homepage HTML in a non-production environment first; this workspace cannot fetch the site directly, so production HTML compatibility has not been confirmed.


## Chat privacy and limits

The chat explains that live prompts are sent to the configured AI service and asks users to avoid sharing passwords or sensitive personal information. The account section includes an accessible, expandable prototype privacy disclosure covering live-provider/source processing, explicit chat saving, localStorage-held session tokens, the untested deletion flow, and unverified deployment retention. It is transparency guidance, not a complete legally approved privacy policy. Chat history remains in the current browser session unless a signed-in user explicitly saves it; saved conversations require the unapplied profile/saved-chat migration and configured Supabase Auth/RLS. Messages are limited to 2,000 characters in the interface and validated again in the chat hook, matching the edge-function limit. The clear-conversation control invalidates pending responses so an old reply cannot reappear after clearing. Out-of-scope worldly questions are blocked locally and again by the Edge Function before provider calls; see `docs/ISLAMIC-ONLY-SCOPE.md`.


### Islamic answer provenance safeguards

The app has a narrow post-response citation scanner, not a full religious fact-checker. Qur’an verse references are accepted as sourced only when the matching verse was retrieved by the server. A separate server-side hadith lookup supports only one explicit number from six supported collection slugs; the record must match the requested collection/number and contain English text. Returned source grades are shown only if the API actually supplies them. Ambiguous, unsupported, missing or unavailable references fail closed. This does not provide topic search, independent scholarly authentication, tafsir, or a fatwa; other generated answers still must not invent hadith citations.

The app avoids treating a clock time such as “3:15 PM” as a verse reference just because the response mentions a Qur’an lesson. These are pattern-based safeguards only: they cannot verify paraphrases, quotation accuracy, tafsir, scholarly disagreement, or fiqh reasoning. The hadith lookup still needs an approved API key, live non-production verification and qualified review.

Run all dependency-free source-safety and mocked-integration checks with `npm run verify:offline`. The narrow Sunnah.com lookup also has a standalone test command: `npm run smoke:hadith-lookup`. You can run individual checks such as `npm run smoke:islamic-citation-safety`, `npm run smoke:quran-reference`, `npm run smoke:quran-provenance`, `npm run smoke:provider-response`, `npm run smoke:islamic-topic-scope`, `npm run smoke:zakaria-live`, and `npm run test:zakaria-live-integration`. These smoke/mock suites do not replace the full Vitest suite, production build, browser tests, or live service verification. The live provider validates the Edge Function response shape and only renders Qur’an source links from the expected HTTPS alquran.cloud ayah endpoint; malformed optional source metadata is omitted instead of becoming a clickable link. The shared numeric-reference parser is used by both the browser and Supabase Edge Function to avoid parser drift; it rejects likely clock times such as “3:15 PM” without rejecting clearly labelled verse references.


### Qur’an source provenance

The retrieved verse block is labelled **RETRIEVED QUR’AN TRANSLATION SOURCE** rather than “verified source”. The app checks that the response matches the requested reference and selected translation edition, then identifies the alquran.cloud API endpoint. This is a source-retrieval check only; it does not verify tafsir, interpretation, scholarly conclusions, or whether a verse supports a particular argument. The dependency-free provenance smoke check guards this wording and the source URL expectations.


## Current release readiness

Latest checked status (v71, 27 October 2026): **NOT READY for full technical sign-off, real personal data, pilot, or production**. The current assertion total and suite count are recorded in `docs/PROJECT-PROGRESS-v71.md`; older numbers in `VERIFICATION-REPORT.txt` are historical. The account panel contains a prototype privacy disclosure; the operator must still approve a complete privacy policy and verify actual data handling before public use. `npm run syntax:scan` performs a syntax-only TypeScript/TSX pass, and `npm run scan:secrets` is a heuristic scan, not a formal secret audit. The full dependency install failed because npm registry requests returned `EAI_AGAIN`, so Vitest, semantic typecheck and production build remain blocked. Direct live Zakaria source verification also failed closed in this runtime. See `REVIEW-READINESS.md`, `VERIFICATION-REPORT.txt`, and `docs/OUTSTANDING-BLOCKERS.md` for exact evidence and release gates.

A narrow Sunnah.com hadith lookup has been implemented in source and has mocked tests, but live API access, content/terms review and independent religious review remain outstanding. No eMasjid Live media have been ingested; check `docs/HADITH-AND-EMASJID-LIVE-COMPLIANCE.md` before considering this.

### Automated release checks

GitHub Actions runs the locked dependency install, Vitest, typecheck, production build, offline safety checks, and a disposable PostgreSQL migration/RLS smoke test on pushes and pull requests. The PostgreSQL harness creates a minimal Supabase-compatible `auth` schema and roles inside its throwaway test database; it does not connect to or mutate a hosted project.

To run the database migration smoke test locally, start with an empty disposable PostgreSQL database whose name contains `test` as a delimited word (for example, `zakaria_test`). Set `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, and explicitly set `ZAKARIA_ALLOW_DISPOSABLE_DB_TEST=1`, then run `npm run test:migrations:postgres`. The runner refuses to start without that opt-in and database-name guard. These guardrails do not prove a remote database is disposable: **never point it at production or any database containing real data**. It creates roles/schema and applies every migration. This is a migration/RLS smoke test, not a substitute for a full Supabase local stack or hosted end-to-end tests.


## Age categories and daily Deen reflections

Sign-up asks for age and derives one of six product-defined bands: kids (5–12), teens (13–17), youth (18–24), adults (25–44), middle-aged (45–64), and elderly (65+). The exact age is not saved in the profile; only the category is persisted. The category also guides the live assistant's vocabulary and examples without changing Islamic evidence or rulings. Under-13 account creation is now paused in the app client; a guardian checkbox alone is not sufficient. A separate server-side Supabase Auth registration restriction and independently reviewed guardian, privacy and safeguarding process are still required before real children may register. The kids category remains available for family-supervised public learning without creating an account.

The daily section cycles through a small curated set of Qur'an and hadith references by local calendar day, with links to read the source in context. English meanings are paraphrases, not verbatim translation or hadith text. Content has not yet received independent scholarly review, and the rotation is a prototype rather than a complete daily content service. The age-band migration `supabase/migrations/20261024190000_add_age_category_to_profiles.sql` must be reviewed and applied in a disposable/non-production project before profile storage is operational.

### Latest local security hardening (24 October 2026)

The chat Edge Function now marks shared JSON responses `no-store`/`no-cache`, adds `nosniff` and an explicit UTF-8 JSON content type, and advertises only `POST, OPTIONS` in CORS. Four source-level regression assertions were added. Latest offline verification: 334/334 assertions across 19 suites. These checks do not replace a full install/build, live deployment check, database execution or independent review.


### v71 current source improvements (27 October 2026)

- Browser account switches and sign-out invalidate the current chat and stale profile responses; auth changes from another tab also reset the previous account’s visible data.
- Guest and account-specific study notebooks use separate browser storage keys; they are not encrypted or server-synced. Older guest notes remain in guest storage and can be manually backed up/imported.
- Saved-chat and community-alert browser REST requests now share canonical HTTPS/public-key checks, redirect refusal, cache disabling, caller cancellation and bounded body-consumption deadlines.
- Signed-in saved-chat JSON export is available; backups are private and never contain authentication tokens.
- A **new, unapplied SQL migration** enforces the twenty-saved-conversations-per-account limit, including concurrent inserts, at the database boundary.
- Under-13 signup is stopped in the app client until verified guardian safeguards and server-side restrictions are ready. The public learning tools remain available.
- **No full React build, live Supabase/PosgreSQL test, live source validation or independent community/religious review is claimed** by these source changes.

## v75 timetable adapter and verification (28 October 2026)

The read-only public `zakaria-timetable` Edge Function can be deployed separately once authorised and verified. It reads only two allowlisted public Zakaria pages, requires a complete five-daily-prayer table matching the current London date, and returns `503` rather than inventing times. The dashboard derives the URL from `VITE_SUPABASE_URL` or uses `VITE_ZAKARIA_TIMETABLE_API` if explicitly configured. The Jumu'ah field is intentionally `null` when not separately published; **Zuhr is never substituted**. `supabase/config.toml` declares the function public (`verify_jwt=false`). Its short-lived cache is per Edge isolate, not a substitute for gateway rate limits.

Testing includes `scripts/smoke-v75-edge-timetable.mjs` and `scripts/smoke-v75-upstream-throttle.mjs` as part of `npm run verify:offline`. See `docs/PROJECT-PROGRESS-v75.md` for evidence and release blockers. This is not official mosque endorsement, a live test, or production approval.

## v104 seven-page enhancements

The top navigation stays **Daily reflection / Your journey / Ask Zakaria AI / Explore / How it works / Community / Start here ↗**. v104 adds a private reflection workspace, an optional session-only seven-topic study planner, source-review guidance, source-aware chat-starter selections, four Explore collections, two more beginner routes and more pre-visit source-verification guidance. It preserves the established green, cream and gold theme and the same project mark. See `RELEASE-v104.md` for actual test evidence and outstanding launch blockers.

## v112 deployment-revision checks (not a launch certificate)

`npm run build` now writes `public/build-info.json` before the React/Vite bundle is generated. In GitHub Actions and supported cloud build hosts, the marker includes **only a Git commit SHA and provider name**, never tokens, personal data or secret values. Local builds without CI commit evidence say `local-unverified`. The staging job compares the deployed `/build-info.json` against the SHA of the workflow being tested, and it cannot begin until the app build and disposable PostgreSQL migration jobs both pass. The separate technical-evidence job is opt-in and only passes when all three jobs pass. It is **not** public-release approval, nor proof of a signed software supply chain.

Run dependency-free source checks with `npm run smoke:v112-technical-release`. Real staging needs a canonical HTTPS URL, the exact built commit deployed to that URL, configured private staging Supabase and authorised operator review. See `docs/TECHNICAL-STAGING-EVIDENCE-v112.md`.

## v113 disposable PostgreSQL test safeguards (29 October 2026)

The destructive migration/RLS test and concurrent saved-chat quota test now share one fail-closed PostgreSQL target guard. In addition to the original explicit disposable opt-in and loopback hostname rule, they refuse `PGHOSTADDR`, libpq service indirection, database URI/connection strings and invalid ports; a read-only `psql -X` identity check must succeed before SQL writes. See `docs/V113-POSTGRES-TEST-TARGET-SAFETY.md` and run `npm run smoke:v113-postgres-guards`. No real PostgreSQL was tested in this environment; these scripts must only be used against an operator-verified, isolated disposable local database.


## v114 seven-page browser verification

The main page layout has seven distinct top-level destinations. `npm run smoke:v114-preview-chromium` exercises the **standalone static design preview** in a real Chromium process, without React or network services. Once dependencies install and `npm run build` succeeds, `npm run smoke:browser` checks the **actual compiled React Home and all seven dedicated page routes**. The HTML preview must never be presented as a deployed functional chatbot; see `RELEASE-v114.md`.


## v116 downloadable offline website
A complete dependency-free `index.html` lives under [`downloadable-website/`](downloadable-website/). It can be opened directly from disk without npm or an AI backend. Separate downloadable HTML and ZIP artifacts are generated for users. This is an explicitly non-live offline edition. See `RELEASE-v116.md`.


## Downloadable website v117
Two complementary static distributions are included. `downloadable-website/` contains a **single-file** offline HTML (open immediately after extraction), while `installable-website/` contains a **Progressive Web App** that supports browser installation and offline reload **after being hosted on HTTPS or localhost**. Both are non-live, independent prototypes—not the React/Supabase/Groq chatbot. Never upload keys or local notes to static hosts. See `installable-website/README.md`.


## v118 static website (independent offline preview)

The `downloadable-website/index.html` file can be opened directly without hosting. The `installable-website/` directory is an HTTPS-hosted PWA edition that now verifies its four-file static cache before saying offline-ready. It has a manual install prompt and a `Check offline readiness` button. New `_headers` provide a security baseline on hosts that support that file format. The seven main pages remain unchanged. For a real HTTPS preview, upload only `installable-website/` to a static host; then run `node scripts/check-v118-deployed-static-site.mjs https://your-site.example/`. The preview does **not** connect to the AI, Supabase, or official mosque notices.

## v119: Own-domain hosting and installed app identity

The same registered **HTTPS domain** can host the website and the installable PWA; it is not necessary to buy another domain for the home-screen application. This repository includes `docs/CUSTOM-DOMAIN-AND-PWA-v119.md`, the static deploy package in `installable-website/`, SHA-256 release fingerprints, and a **read-only** live check (`node scripts/check-v119-domain-deployment.mjs https://YOUR-OWN-DOMAIN/`). A registrar/account owner still needs to acquire a domain and attach the hosting DNS; none is pre-registered by this project. The static edition is a clearly labelled offline prototype and does **not** contain connected AI or live mosque data.

The installable PWA provides seven home-screen launcher shortcuts. A real signed Android APK or Apple App Store build is **not** included. Read the operator guide before turning on any authentication or AI services.


## Canonical v120 handoff

Preferred custom domain is `zakaria.ai` **if registered by the owner**; there is no verified live domain yet. See `docs/ZAKARIA-AI-DOMAIN-v120.md`. The source ships one standalone HTML download and an independent static installable PWA. Neither connects to live AI. Domain verification: `node scripts/check-v120-zakaria-domain.mjs https://zakaria.ai/` (only after DNS and HTTPS are configured). Never upload the whole developer source publicly.

### v121 production-readiness checks (static site and full app are separate)

To verify the public static app through an actual loopback HTTP server (no npm dependencies):

```bash
npm run smoke:v121-local-http-assets
```

To test **real Chromium Service Worker installation, cache and offline reload** (requires a browser permitted to navigate to localhost):

```bash
npm run smoke:v121-real-pwa-browser
```

This latter command deliberately fails in locked-down environments that block Chromium's local HTTP navigation; do not misreport mocked tests as a pass. A separate GitHub Actions `static_preview` job must pass this test before it publishes a static review ZIP artifact. To produce the reviewed public ZIP after fingerprint verification:

```bash
npm run package:static
```

See `docs/V121-LAUNCH-READINESS-TRACKS.md` and `RELEASE-v121.md`. **Neither static preview tests nor a downloaded HTML file prove the real React/Supabase/Groq chatbot is deployed or safe.**


## v122: controlled static-only hosted draft preview

The canonical source includes an **optional** GitHub Actions draft-only Netlify deployment job. It is disabled by default, requires real `static_preview` browser tests first, and refuses secret/configuration and public-asset discrepancies. It does not publish to a production domain or deploy the AI service. Read `docs/V122-STATIC-DRAFT-PUBLISH.md` and run `npm run smoke:v122-draft-publish`. Never paste Netlify credentials into source or chat.

### v128 account-recovery isolation

Password recovery now requires a confirmed Supabase Auth user ID and preserves unrelated signed-in sessions, including the account-panel UI. Run `npm run smoke:v128-account-recovery-isolation` for 85 dependency-free API checks; see `RELEASE-v128.md` and `docs/V128-LIVE-RECOVERY-TEST-PLAN.md`. These checks use mock HTTP responses, **not** a live Supabase instance.
