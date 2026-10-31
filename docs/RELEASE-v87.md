# Zakaria AI v87 — Release handoff

### First steps

1. Review `docs/PROJECT-PROGRESS-v87.md` for what changed and what remains blocked.
2. Install dependencies using `npm ci` on a connected computer. Keep secrets out of client environment variables; only public `VITE_` values go in the frontend, while provider keys stay in Supabase function secrets.
3. Run `node scripts/verify-offline.mjs`, `node scripts/syntax-scan.mjs`, `node scripts/scan-handoff-secrets.mjs`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`.
4. Validate the `Source & trust check` inside the chat for an unsourced live reply, an exact Qur’an verse, an exact hadith lookup, a server citation rejection, and an offline/fixed response. Never treat metadata as authentication.
5. Test an email address, plausible UK mobile number, API-token-style string, and benign Deen question in the chat input. Test Send click and Enter, editing then sending, and Send anyway.
6. Complete real database/staging review and authorisation before public deployment.

### Changed files

- `src/features/chat/answer-evidence.ts` (new)
- `src/features/chat/privacy-preflight.ts` (new)
- `src/components/ChatSection.tsx`, `src/styles/global.css`
- `src/features/chat/types.ts`, `src/features/chat/demo-responses.ts`, `src/features/chat/use-zakaria-chat.ts`
- `src/zakaria-ai/provider/types.ts`, `src/zakaria-ai/provider/response-validation.ts`, `src/zakaria-ai/provider/live.ts`
- `src/features/saved-conversations-api.ts`
- `scripts/smoke-v87-chat-trust.mjs` (new), `scripts/verify-offline.mjs`
- Four older source-contract smoke tests updated to assert the stronger contracts, not disabled

**Reviewer warning:** This is source code, not a verified deployed release. A green offline test does not certify Islamic content or production security.
