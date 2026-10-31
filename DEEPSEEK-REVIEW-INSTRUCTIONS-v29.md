# DeepSeek review instructions — Zakaria AI v29

Please inspect BOTH the code project in this ZIP and the standalone `Zakaria-AI-Website-Preview.html` in this folder. Do not review only this instruction file or infer the website from source code.

## Review goals
1. Open/render the standalone HTML in a browser or HTML preview if available. Inspect desktop and mobile layouts, keyboard-only operation, theme toggle, Urdu toggle, chat send/typing state, follow-up chips, crisis keyword examples, report dialog focus trap/return focus, report JSON export, journey progress persistence, pathway search, and dark-mode contrast.
2. Read the actual React/Vite code and Supabase functions/migrations. Distinguish features in the React application from features implemented only in the standalone preview.
3. Review security, privacy, access controls, prompt-injection resistance, Islamic-only scope enforcement, citations/source verification, safeguarding, and any handling of user profiles or saved chats. Do not treat comments or documentation as proof the behavior is enforced.
4. Identify bugs with exact file paths, relevant code excerpts/line numbers, severity (Critical/High/Medium/Low), impact, reproduction steps, and a concrete suggested fix.
5. Review crisis routing as a demo heuristic only. Do not claim it is a reliable crisis classifier. Check UK signposting and the non-UK fallback.
6. Assess whether any UI text overstates capabilities, mosque affiliation, human monitoring, source verification, persistence, or report delivery.
7. Check accessibility (WCAG 2.2 AA where practical), responsive layout, keyboard focus, semantic landmarks, ARIA, contrast, reduced motion, and language/RTL honesty.
8. Recommend the next 5 changes by risk reduction and user value. Separate release blockers from polish.

## Required output
- Executive summary and clear readiness verdict (demo / internal test / stakeholder demo / pilot / public launch).
- Table of findings: ID, severity, file path + line, evidence, impact, reproduction, recommendation.
- Separate website-preview review and React/backend review.
- Tests actually run and exact commands/results; clearly list tests not run. Do not claim tests passed without running them.
- Security/privacy review, religious-source and scholarly-review gaps, and a prioritized remediation plan.
- List any false positives or uncertain findings that require manual verification.

## Project boundaries
- The prototype must answer Islam/Deen-related questions only; unrelated worldly questions should be politely redirected.
- Never fabricate Qur'an/hadith citations, mosque facts, prayer times, or announcements.
- No claim of Zakaria Masjid endorsement without explicit authorization.
- The AI is not an imam/mufti and must not issue personal fatwas.
- Reports in the static preview are local-only and are not sent to a human.
- The standalone HTML preview and React/Vite application are separate implementations; report their differences rather than assuming one represents the other.
- Never recommend public deployment before security, data protection, safeguarding, religious review, and live-system tests are independently completed.
