# Zakaria AI — reviewer hand-off

Thank you for reviewing this prototype. Please read this page before trying to run it.

## Current status

**Prototype only — not yet verified for full technical review or public use.** The project has not been confirmed deployed, and provider-backed chat has not been verified. Do not treat the prototype as an official Zakaria Masjid service or as a source of authoritative religious rulings.

## What to review

1. Product flow and interface: does the experience make sense for the intended community?
2. Trust and safety: does it clearly distinguish verified local mosque information from general guidance?
3. Failure states: are missing configuration, unavailable sources and errors explained honestly?
4. Account features: review optional sign-up/sign-in/sign-out, profile writes, password recovery, saved-conversation save/load/delete, and the account-deletion flow. These are present in source but have not been end-to-end verified against a configured Supabase project; the profile/saved-chat migration remains unapplied.
5. Islamic-only scope: confirm unrelated worldly questions are refused in the UI and at the Edge Function boundary, while Islamic questions, contextual follow-ups, greetings and safety disclosures behave appropriately.
6. Privacy: review the expandable privacy disclosure in the account panel; are profile fields and stored conversations necessary, is processing understandable, and are API secrets kept server-side?
7. Accessibility and mobile usability.

Please use `REVIEW-FEEDBACK-TEMPLATE.md` to record findings. Separate bugs from feature suggestions, and include steps to reproduce issues.

## Run locally (Windows)

1. Install Node.js 22 LTS (including npm).
2. Extract the project ZIP to a writable folder.
3. Open that folder and double-click `VERIFY-ZAKARIA-AI.bat`.
4. Review `VERIFICATION-REPORT.txt`. The script needs internet access for dependency installation and live-source checks. A blocked network is not evidence that a check passed.
5. To start the interface after dependencies are installed, double-click `START-ZAKARIA-AI.bat` or run `npm run dev` in that folder.

For Mac/Linux instructions, see `docs/LOCAL-RUN.md`.

## Important safety and setup notes

- `.env.example` is a template, not working credentials. No live secrets should be supplied in a review ZIP.
- Real AI chat requires a separately configured Supabase project, a deployed Edge Function and a server-side Groq API key. Do not put provider keys in frontend environment variables or commit them.
- Never use production credentials or real personal data for review. Use a non-production project and test accounts only.
- The source parser's fixture and mocked integration tests do not prove that the current live mosque website can be fetched or parsed.
- Local prayer times, events, announcements, services and contact details must be verified against official sources. Do not infer missing information or invent listings.
- No eMasjid Live recordings have been copied into this project; obtain permission before considering any reuse.
- No deployment, live database migration or paid service setup is part of this hand-off. Two new migrations enforce saved-chat structure/source provenance and HMAC-pseudonymous rate-limit keys. For a non-production test, deploy the updated `zakaria-ai-chat` Edge Function before applying `20261024170000_privacy_harden_rate_limit_identifiers.sql`; then verify rate limiting through the actual gateway and confirm the forwarded IP is trustworthy.

## Files to read first

- `REVIEW-READINESS.md` — current gates and known blockers.
- `VERIFICATION-REPORT.txt` — latest verification evidence.
- `SECURITY-REVIEW.md` — security considerations.
- `docs/KNOWLEDGE-BASE-SOURCES.md` — source and provenance rules.
- `docs/ISLAMIC-ONLY-SCOPE.md` — the intended topic boundary, exceptions and classifier limitations.
- `REVIEW-FEEDBACK-TEMPLATE.md` — feedback format.
