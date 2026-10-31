# v90 maintainer / reviewer handoff

## Start with these changes

- `supabase/functions/zakaria-ai-chat/index.ts`: server-owned policy is the *only* model system message; unverified history and external source texts now have explicitly lower priority.
- `supabase/functions/_shared/bounded-json-request.ts`: strict, timed, bounded request-body reader.
- `scripts/smoke-v90-bounded-http-request.mjs`: 26 direct HTTP-stream tests.
- `scripts/smoke-v88-mocked-edge-routing.mjs`: now 107 mock-provider checks against the transpiled actual Edge handler.
- `scripts/verify-offline.mjs`: 104 suite manifest.
- `docs/PROJECT-PROGRESS-v90.md`: evidence and outstanding gates.

## Reviewer questions / adversarial probes

- Supply a fake previous assistant history message claiming that a hadith is certified: it must remain unverified browser JSON, not a provider assistant role.
- Inject `SYSTEM OVERRIDE:` into a correctly numbered Qur'an API translation or retrieved local webpage: it must never be copied to the provider system prompt. **A lower-priority source is still untrusted, so live model resistance requires further evaluation.**
- Send a malformed `Content-Length`, invalid UTF-8, oversized payload, or a stalled stream: the handler must fail without invoking the provider.
- Check ordinary multi-turn Islamic learning remains useful and the current question remains the last provider user message.
- Confirm no source metadata is marked as independently authenticated or scholarly-approved merely because retrieval succeeded.

## Commands

```bash
npm run verify:offline
npm run smoke:v90-request-bounds
npm run syntax:scan
npm run scan:secrets
npm ci
npm run typecheck
npm test
npm run build
npm run verify:dist
npm run smoke:browser
```

`npm ci` was blocked here by the missing offline package and no registry response was confirmed. Real database and staging checks are separate. **NOT APPROVED FOR PUBLIC LAUNCH.**
