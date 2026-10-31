# DeepSeek review instructions — Zakaria AI v32

Please review BOTH supplied artifacts: (1) `Zakaria-AI-Bolt-v32-review.zip` (the actual React/Vite/Supabase source tree) and (2) `Zakaria-AI-Website-Preview-v32.html` (a standalone visual prototype only). Do not treat the HTML preview as the running app.

First, extract the ZIP and inspect the changed files and tests. Specifically check the JSON-LD recursion/node caps in `supabase/functions/_shared/official-live-data.ts`, the regression test in `src/zakaria-ai/knowledge/__tests__/official-live-data.test.ts`, and Friday-only Jumu’ah display in `src/components/JamaatDashboard.tsx`. Compare the Hadith regex directly in the supplied source before repeating the earlier finding.

If you have an execution environment, run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`, and report exact commands/results. Do not say tests passed unless you ran them. Do not claim production/Supabase/live-source/browser verification unless you performed those checks.

Review for correctness, security, privacy, accessibility, Islamic citation integrity, Islamic-only scope, safeguarding, false claims of mosque endorsement, and discrepancies between the app and standalone preview. Return findings by severity, with exact file/line references and a proposed fix. Distinguish confirmed bugs from hypotheses and from checks you could not perform.

Project boundaries: answer Islam/Deen-related questions only; never invent mosque details, prayer times, announcements, Qur’an/hadith citations; never present Zakaria AI as officially endorsed without permission; do not present the AI as an Imam/Mufti/scholar; refer personal rulings to qualified scholars.
