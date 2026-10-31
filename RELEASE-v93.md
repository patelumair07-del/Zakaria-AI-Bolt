# Zakaria AI v93 — Editable maintainer handoff

**Source-only ZIP. Not production-certified or mosque-endorsed.**

## What changed

Users can now control whether previous conversation turns accompany their next AI question. The checkbox is **off by default** for every fresh page session and resets to off on conversation clear, saved chat load and account switch. This toggle changes both client-side topic-context selection and the submitted request. In the opted-in state, previously recognised private turns are still filtered before network submission, but the privacy pattern recogniser remains imperfect.

The new option does not stop the current question reaching the app server/AI provider or retract a previously sent request. The existing v92 direct-current-message privacy blocks remain active.

## Verification

- Full offline suite: **107 suites / 10,003,305 assertions passed**.
- New history consent tests: **37/37 passed**, including mocked HTTP body inspection.
- Syntax transpilation: 125 TS/TSX files passed.
- Focused semantic TypeScript check: passed for pure chat history helper.
- Secret-pattern scan passed (heuristic).
- **Not passed / not attempted successfully:** dependency install, complete typecheck, production build, real browser UI, live PostgreSQL, real Supabase/Groq, private staging, verified Islamic sources, scholarly/privacy/safeguarding sign-off.

## Local maintainer commands

```sh
npm ci
npm run verify:offline
npm run typecheck
npm test
npm run build
npm run verify:dist
npm run smoke:browser
```

`npm ci` needs registry access, which was not available in this build environment. None of these incomplete downstream checks is represented as green. For the wider launch checklist and verified commands, see `docs/PROJECT-PROGRESS-v93.md` and `.github/workflows/zakaria-ai-ci.yml`.

**Implementation estimate 91.9%; verified launch readiness estimate 52.0%. Release blocked.**
