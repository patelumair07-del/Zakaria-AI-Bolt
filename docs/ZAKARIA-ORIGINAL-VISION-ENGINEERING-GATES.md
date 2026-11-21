# Zakaria AI: original vision, trust boundaries and engineering release gates

**Status:** internal working document, 20 November 2026. Not a product launch announcement or religious endorsement. Refer to the actual code, CI runs and qualified reviewer records for evidence.

## Product contract — preserve instead of expanding features

Zakaria AI was designed as an **independent** Islamic learning companion and a **carefully sourced** Dewsbury community guide. General Islamic explanations are distinct from current factual claims about Zakaria Masjid, Rida Boys and Rida Girls. Preserve the existing green-and-cream identity, five exploratory pathways, mobile-first interaction, and existing seven-page React navigation. Pathways do not imply that an institution offers a service.

The engineering bar is accuracy, privacy, safety, responsiveness, accessibility, maintainability and honest release evidence. New functions, modules, badges or inflated synthetic counts are not measures of progress.

## Non-negotiable claims and supporting code

| Promise | Source boundary | Evidence still required |
| --- | --- | --- |
| Never invent a Qur'an verse number, quotation or hadith grade | `supabase/functions/_shared/citation-safety.ts`, `quran-answer-integrity.ts`, `src/features/chat/source-validation.ts`; explicit out-of-range verse claims now trigger a fail-closed replacement | Expert evaluation against varied adversarial outputs and exact Arabic/translation requirements; citations are **retrieval-only**, not interpretation certification |
| Do not fabricate official local timetable, programmes, fees, admissions or announcements | `official-live-data.ts`, `local-source-gate.ts`; date-matched source checks and strict official URL allowlists | Current official owner approval of content, freshness, and manually checked timetable/event scenarios across dates |
| No silent transmission of private notes or entire chat history | `use-zakaria-chat.ts`, `transport-history.ts`, private study notebook and storage/backup guards | Real account switch/logout/deletion/backup QA on a separately authorised staging identity; browser localStorage is not encrypted |
| Untrusted provider/network bodies cannot be promoted to successful answers by malformed JSON, size, invalid UTF-8, redirect, or late cancellation | `src/zakaria-ai/provider/live.ts` shares the Edge `bounded-json-response.ts` reader; strict URL config and AbortSignal deadline | Approved live staging with failure injection and observed HTTP headers; Node/Chromium CI and mocked integration are necessary but not sufficient |
| Safeguarding and complex religious rulings require special handling and human referral | Shared `topic-scope.ts`, `chat-privacy-guard.ts`, reviewer request workflow | Documented qualified safeguarding review, live service escalation process and child/minor-use checks before broad release |
| The application is usable, accessible and responsive | Existing five pathways/green-and-cream UI, 7 React routes, progressive loading, focus handling and real Chromium smoke | Manual real mobile-device navigation, screen reader and keyboard testing; synthetic and screenshot reviews are not user acceptance |
| Only technical launch-readiness can be claimed until approved | Draft PR #20 and Linear issues UMA-5 (staging), UMA-6 (real account privacy), UMA-7 (religious/safeguarding review), UMA-8 (engineering) | Explicit owner approval, editorial sign-off, privacy/retention review and deployment receipts, not a READY status for an old static preview |

## Specific maintenance changes (not product features)

- The canonical scanner now detects impossible **explicit** verse references even though normal valid-reference extraction ignores them. Exact verse retrieval remains server-controlled. The scanner is a pattern-based backstop: it does **not** detect every possible unsupported religious statement.
- The live browser provider uses the **same** size-limited, strict UTF-8 JSON reader as the Edge/shared code, reducing drift and rejecting malformed length claims.
- Abort is enforced before sending and after a complete response body, not merely by trusting network transports to respect cancellation.
- Regression coverage includes direct mocked HTTP response tests plus a real Edge handler invoked against mocked database and model services, proving that a fabricated Qur'an reference is suppressed without making paid or live network calls.
- Prior focus-timer and notebook changes improved monotonic timing and cross-tab deletion/import handling; continue auditing races without broadening what is persisted.

## Release gates / do not bypass

1. Keep PR #20 **draft** and do not merge into main until an explicit review decision. Main has an independent migration line.
2. Run both latest-head GitHub workflows. Distinguish **Vitest test cases**, synthetic repeated assertions, Chromium smoke, SQL tests and real-user acceptance; never combine them into one marketing total.
3. Run a protected staging **React** deployment only after the owner authorises it; existing Vercel lab served an older **static v132** artifact and is not evidence for this app.
4. Independently verify live Auth/RLS, user session expiry, reset, account switching, consent withdrawal and data deletion against isolated non-production credentials. Do not use real people's private religious questions as fixtures.
5. Require named qualified review of sensitive Islamic content, mosque/school information, safeguarding and release copy; do not claim official Zakaria Masjid affiliation without it.
6. Keep API keys server-side; never enable paid AI usage, public publishing or domain changes without explicit approval.
