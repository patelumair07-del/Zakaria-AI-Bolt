# Zakaria AI v89 — source-first routing and relevant local information

**Date:** 29 October 2026  
**Base:** working v88 source snapshot  
**Stage:** development handoff for independent technical and Islamic review; **not a live release**

## Purpose and real code changes

1. **Mixed-source refusal before any external call.** A message that explicitly requests both a numbered Qur'an verse and numbered hadith now receives a clear non-model response asking for one at a time. Previously the hadith branch could take priority and omit the Qur'an request entirely. The guard also catches an explicitly invalid Qur'an reference paired with numbered hadith.
2. **No unverified scripture quote selection by topic.** Requests such as “Quote an authentic hadith about patience” or “Show me a Qur'an verse about gratitude” now get a fixed source-availability answer if the user gives no exact numerical reference. The current provider only performs **exact-reference** retrieval. A model must not invent a citation to fill in an unavailable topic-search feature. General explanations (“What is a hadith?”, “Why is Fajr important?”) remain allowed, subject to existing safety checks. There is intentionally no pretence of a topic-search capability.
3. **Relevance-aware local source retrieval.** Questions about general Islamic lessons, prophetic history, and the meaning of prayers do not trigger unrelated HTTP requests to local timetable/events pages. Real current-time questions and current Zakaria events/announcements still trigger the official-source validation path, including Urdu-script prayer-time language. This minimises exposure to unrelated retrieved HTML and avoids accidentally implying a theological question was answered with current mosque data.
4. **No-provider behaviour tested.** Even with the model key unset, exact-source limitations still receive fixed, informative replies. An unconfigured numbered hadith lookup remains source-unavailable rather than turning into model-generated text.
5. **Tested the real Edge HTTP handler with mocked upstream providers**, plus dependency-free tests of pure routing and live-information intent detection. All results are from local mocks; actual network and database service responses remain unverified.

## Verification, 29 October 2026

- **10,003,098/10,003,098 dependency-free assertions across 103 suites** passed, recorded in `/mnt/data/zakaria-v89-offline.log`. The majority are mechanically repeated numerical/property checks and must NOT be described as millions of independent end-to-end tests.
- New direct source/intention tests: `scripts/smoke-v89-source-and-local-intent.mjs`: **54/54**.
- Expanded actual-handler mock tests: `scripts/smoke-v88-mocked-edge-routing.mjs`: **84/84**, up from 51/51 in v88. Includes mixed requests, topic-only quotation requests, model-key-absent paths, and no-fallback requirements.
- TypeScript/TSX syntax scan: **123** files, no diagnostics (syntactic only).
- Focused semantic `tsc` check of `source-request-gate.ts` and `official-live-data.ts`: **passed**.
- Heuristic token/secret scan: **passed**, not a security audit.
- `npm ci --offline --ignore-scripts`: **BLOCKED**, missing cached `yallist@3.1.1`. Therefore a full npm dependency install, React/Vite bundle, Vitest suite and compiled browser integration remain **NOT verified** here.
- Real PostgreSQL RLS testing, Supabase functions staging, upstream service integration, mosque approval, Islamic scholarly review and full penetration tests: **NOT performed** in this release.

## Subjective completion estimates, not automated test coverage

- Implementation estimate: **90.0%** (up from 89.6%). Meaningful central routing reliability improved; this is *not* evidence that production is ready.
- Launch readiness estimate: **52.0%** (unchanged). Major real-world gates remain open.

## Safety and limitations

- Islam/Deen-only educational companion, not a qualified scholar, fatwa service, or official representative of Zakaria Masjid.
- Qur'an translation retrieval is still English-only in this version; verse matching and links are not independent theological authentication.
- Exact hadith records still require a supported collection/number and a real Sunnah.com key. Source retrieval is not a grading certification.
- Source-intent classification is deterministic and heuristic. It cannot correctly classify every wording, Urdu transliteration, or slang phrase. Users should be shown a clear option to try again or check a source directly.
- Refusing to pick a hadith or verse by topic is an intentional accuracy trade-off until a separately vetted, auditable topic-search corpus is implemented.
- Avoid presenting apparent local prayer times, announcements, or special events without a current date-matched official source and independent approval.

## Next priority: verified actual deployment and approval

1. Install locked dependencies on a networked machine; complete `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, `npm run verify:dist` and the real built-React browser smoke suite.
2. Apply migrations to disposable PostgreSQL and run cross-account RLS tests. Inspect auth, data retention, and account deletion.
3. Deploy to **private HTTPS staging**, configure scoped Supabase and Groq secrets, and test real live response limits, timeouts, privacy disclosures, safe fallbacks, Qur'an and hadith retrieval, and dates/timezones.
4. Get qualified Islamic review of religious explanations, hadith grading and safeguarding; check any local data with authorised mosque contacts. Do not imply endorsement before written authorisation.
5. Only then consider a limited, supervised community pilot; public launch must wait for all required approvals.
