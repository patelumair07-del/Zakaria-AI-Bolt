# v89 handoff — technical and content reviewers

## Changes to inspect first

- `supabase/functions/_shared/source-request-gate.ts`: fails closed for mixed numbered hadith + Qur'an messages, and for topic-only *exact quote* requests without retrievable references.
- `supabase/functions/zakaria-ai-chat/index.ts`: the source gate is executed after scope/safeguarding/scholar escalation but **before** either source API or Groq.
- `supabase/functions/_shared/official-live-data.ts`: `classifyLiveZakariaQuery` reduces unrelated mosque-site reads while keeping current local data requests.
- `scripts/smoke-v89-source-and-local-intent.mjs`: 54 contract and behavioural checks.
- `scripts/smoke-v88-mocked-edge-routing.mjs`: 84 checks of the *actual* transpiled Edge handler with mocked dependencies.

## Regression commands (working project root)

```bash
npm ci
npm run verify:offline
npm run syntax:scan
npm run scan:secrets
npm test
npm run typecheck
npm run build
npm run verify:dist
npm run smoke:browser
```

For PostgreSQL, use a disposable database and run `npm run test:migrations:postgres` with the required environment. Keep staging passwords, Groq keys, Supabase service keys and connection strings in deployment secrets **only**.

## Reviewer prompts

- `Show me Quran 2:255` — exact-source English translation route.
- `Show Sahih Bukhari 1 and Quran 2:255` — fixed instruction to ask one reference at a time, without a provider call.
- `Quote an authentic hadith about patience` — asks for exact reference; does not hallucinate a narration.
- `What is a hadith?` — normal educational answer, not blocked by topic-only quotation guard.
- `Why is Fajr important?` — general teaching, no mosque website read.
- `What time is Fajr today?` — current timetable validation, or fail closed if the correct official date is unavailable.
- `What events happened in the Hijrah?` — general religious/history topic, no local events page read.
- `Are there Zakaria Masjid classes this week?` — local events path, not a guaranteed listing.

## Approval status

**NOT APPROVED FOR PUBLIC LAUNCH.** No real Vite build, full Vitest run, browser staging, RLS database test, live provider test or independent scholarly endorsement was completed in this environment. The user-facing score is a project-planning estimate, not certification.
