# DeepSeek review instructions — Zakaria AI (v28 handoff)

## Files to review together
1. `Zakaria-AI-Bolt-v28-deepseek-review-pack.zip` — the complete source project, documentation, tests/smoke checks, and standalone preview HTML.
2. `Zakaria-AI-Website-Preview.html` — upload this separately too, so you can inspect the actual visible website demo directly rather than infer its design from React source alone.

## Important distinction
The standalone HTML is a visual/interaction demo. It is not the live React app, does not call a real AI model, does not retrieve verified religious sources, and does not connect to real mosque systems. Its answers are illustrative. The actual React/Vite application is under `src/`; backend/serverless integration and Supabase definitions are elsewhere in the project. Do not conflate the demo with production functionality.

## Suggested local viewing
- Open `Zakaria-AI-Website-Preview.html` in a current browser to inspect the standalone demo.
- For the React application, use Node.js 22.12+ (or a supported version listed in `package.json`), install dependencies with `npm ci`, then run `npm run dev`. If dependency installation is blocked by network/DNS, report that rather than claiming the app ran.
- Inspect `README.md`, `REVIEWER-GUIDE.md`, `SECURITY-REVIEW.md`, `docs/RELEASE-GATE-STATUS-2026-10-25.md`, `docs/ISLAMIC-ONLY-SCOPE.md`, `docs/KNOWLEDGE-BASE-SOURCES.md`, and `docs/REVIEW-DRIVEN-SAFETY-UPDATE-v27.md` for intended scope and known limitations.

## Review request
Please conduct an independent, evidence-based review of BOTH the source code and the visible website. Do not edit files yet. Give findings with file paths and line numbers wherever possible, and classify each as Critical / High / Medium / Low / Suggestion.

### 1. Source-code review
- Identify actual app entry points and explain the architecture briefly.
- Check Islamic-only scope enforcement in UI, API/server-side logic, model instructions, and any fallback paths. Can a user prompt the system into answering unrelated worldly topics?
- Check citation/source provenance: Qur'an and hadith handling, fabricated-source prevention, unsupported answers, and scholar referral.
- Check data protection, account/profile fields, age category, saved conversations, retention/deletion claims, RLS policies, secrets, rate limits, and community-alert moderation.
- Check XSS/injection risks, unsafe HTML rendering, URL handling, SSRF/open redirects, auth/session boundaries, error leakage, and abuse controls.
- Check accessibility, keyboard flow, mobile responsiveness, dark mode, RTL/localisation readiness, and reduced-motion handling.
- Review Supabase migrations for least privilege, idempotency, RLS correctness, and migration ordering.
- Distinguish code defects from missing configuration, unverified assumptions, and release blockers.

### 2. Website/UX review
Inspect the separately supplied standalone HTML itself. Describe what is visible, then test or reason through the interactions: Islamic-only topic examples, chat clear, pathway search, theme toggle, source disclaimers, report-answer flow, copy action, crisis signposting, responsive layout, keyboard accessibility, and no-JavaScript fallback. Clearly mark anything you could not execute.

### 3. Religious safety and trust
- The product must not present itself as an Imam, Mufti, scholar, or official Zakaria Masjid service.
- Do not assume mosque authorisation or official data access.
- Flag religious claims that require review by qualified scholars. Do not try to replace that human review with your own confidence.
- Flag crisis handling based only on keywords as insufficient for production.
- The project is intended for Islamic/Deen-related questions only, not general worldly queries.

### 4. Deliverables
Return:
1. Executive summary (what is good, what is risky, whether safe for private demo / external review / public release).
2. Prioritised findings table with severity, exact file/line, evidence, impact, and recommended fix.
3. Website visual and interaction review separately from code review.
4. Missing tests and concrete test cases, including adversarial prompts.
5. A proposed fix plan ordered by dependency and risk.
6. Any edits you recommend as a separate patch/diff only after you ask for permission; do not silently rewrite the project.

Be candid. Do not claim tests ran unless you actually ran them. Do not assume the standalone preview and React app are the same implementation. Do not invent issues without evidence; mark uncertainty explicitly.
