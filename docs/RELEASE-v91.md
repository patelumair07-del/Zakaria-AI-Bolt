# Zakaria AI v91 — Maintainer/reviewer handoff

This ZIP is **source code only**, not a verified deployable website. It does not contain API secrets or a configured Supabase project. The UI may use fixed prototype/demo responses if the live provider is unconfigured.

## New privacy behaviour to review

- A sensitive **current user message** can still reach the project's Edge Function (the server) if the user selects Send anyway; the server then returns a fixed refusal instead of contacting Groq, external scripture services or mosque sites.
- Browser-supplied **prior history** containing recognised contact/credential/card patterns is removed **before** network serialization by the client, then checked again at the server before it creates a third-party model payload.
- Immediate locally detected safeguarding disclosures use fixed responses; they are not sent to the general-purpose model. More ambiguous safeguarding routes remain optional and require privacy review.
- The heuristics miss many personal details. Their scope is deliberately narrow and may have false positives. Test with harmless test strings, not real identities or credentials.

## Evidence from this environment

- `npm run verify:offline`: 105 suites / 10,003,230 assertions passed; notably 60 new browser/server privacy checks and 130 mocked Edge handler checks.
- `npm run syntax:scan`: 125 TypeScript/TSX files passed syntax-only transpilation.
- `npm run scan:secrets`: passed heuristic pattern scan; not a thorough security audit.
- Focused global `tsc` check of the shared privacy recogniser and browser privacy preflight: passed.
- **No** live PostgreSQL migrations, RLS, live Groq/Qur'an service test, npm-dependent production bundle, end-to-end React browser check or private staging verification passed in this environment.

## External review checklist

- Verify behaviour of UI privacy warnings, server refusal and safe-history minimisation in a real compiled application.
- Test error, authentication, rate-limit and request-abort behaviour with actual Supabase Edge hosting.
- Verify Islamic citations against original sources; do not equate retrieval from a public API with scholarly authentication.
- Approve privacy policy, monitoring/retention, child safeguarding, local-mosque data provenance and branding permissions before real users provide information.
- Follow the release gates in `docs/PROJECT-PROGRESS-v91.md` and `.github/workflows/zakaria-ai-ci.yml`.

**Planning estimate:** implementation 91.0%; production launch readiness 52.0%. Not ready for public launch or an endorsement claim.
