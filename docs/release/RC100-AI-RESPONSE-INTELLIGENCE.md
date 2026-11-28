# RC100 — AI response and teaching intelligence

**Parent:** RC99 AI conversation intelligence (d8fe52384463ae0cd95f3789d7860177207987c3)  
**Branch:** feature/rc100-ai-response-modes  
**Scope:** user-selected teaching styles carried through the live-provider contract and validated again at the server boundary.

## What changes

RC100 adds seven explicit response styles:

- **Balanced answer** — the default, direct response.
- **Teach me step by step** — structured explanation, definitions, example and recap.
- **Explain simply** — plain language without simplifying away uncertainty or religious nuance.
- **Quiz me** — one question at a time; wait for the learner's answer; only quiz from user-supplied or actually retrieved material.
- **Help me revise** — key points, active-recall prompts and a self-check.
- **Compare ideas** — fair comparison that identifies context, school and interpretation differences.
- **Arabic vocabulary** — separates script, transliteration and meaning; prohibits invented roots or grammar.

## Architecture

- src/features/chat/response-modes.ts defines the finite allowlist, labels, default and runtime guard.
- ChatSection exposes the selection only alongside the existing staging-live action.
- The selected mode is visible in the explicit confirmation prompt.
- The chat hook retains the selected mode for retry; clear/session change resets it.
- Offline/demo requests do not receive the selected mode and remain unchanged.
- The provider request encoder rejects unknown values and serialises the allowlisted mode.
- The Edge Function independently validates the same allowlist. Missing mode defaults to balanced for backwards compatibility.
- The server maps each enum to fixed, developer-authored teaching instructions. No user-supplied prompt text is appended to the system prompt.
- Teaching style is explicitly subordinate to source verification, citation controls and religious-safety instructions.

## Safety boundaries

- Modes change presentation, not authority, truth standards or source access.
- Quiz and revision modes must not invent Qur'an/hadith citations or test disputed rulings as settled facts.
- Comparison mode must not invent consensus or erase legitimate scholarly differences.
- Vocabulary mode must not invent Arabic roots, grammar or vocalisation.
- Zakaria-specific information remains unavailable unless reviewed local sources are added separately.
- No provider key, model, billing, credentials, database, account, live service or deployment configuration was changed.
- No Edge Function was deployed. The source change is committed only to this isolated draft branch.

## Verification

Added tests for:
- Seven unique supported modes and complete labels.
- Rejection of arbitrary strings, prompt-injection-like values and non-string inputs.
- Balanced default in the client request encoder.
- Explicit serialization of every supported mode.
- Rejection of unsupported mode values before transport.
- Server-side Deno tests for the allowlist, invalid values and critical teaching-mode guardrails.

**Not yet executed:** Vitest, TypeScript, production build, browser interaction, Edge Function tests and hosted CI. These are required before the feature can be considered verified. A successful GitHub commit or pull request is not evidence that the app builds or runs.

## Release status

Draft only. Do not merge or deploy until the full build, automated tests, Edge Function validation tests, browser acceptance and the existing release gates pass. Production release still requires explicit approval.
