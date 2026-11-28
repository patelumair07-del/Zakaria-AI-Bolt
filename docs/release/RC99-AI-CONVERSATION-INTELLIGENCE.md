# RC99 — AI conversation intelligence

**Parent:** RC98 integration candidate  
**Branch:** `feature/rc99-ai-conversation-intelligence`  
**Scope:** user-controlled conversation context for explicit staging-live requests.

## Why this change exists

The provider contract and request encoder already supported a bounded history array, and the Edge Function already accepted validated conversation history. The chat UI, however, always called the live provider with only the latest message. The AI therefore could not reliably interpret follow-up questions such as “explain that more simply” or “what about the second point?”

RC99 connects those existing capabilities without silently changing the privacy boundary.

## Behaviour

- Conversation context is **off by default**.
- The setting appears only when the explicit staging-live send action is available.
- When enabled, the user sees a warning and must confirm the live request.
- The context projection is limited to the latest eight eligible messages, with each message capped at 1,200 characters.
- User messages are eligible; assistant messages are eligible only when their status is `live`.
- Local demonstration replies, errors, loading placeholders, notebooks and saved learning records are excluded.
- The existing request encoder applies its additional 20-message / 128 KiB transport limits.
- The selected context is used only for that staging-live request. It is not persisted to local storage or account records.
- Retry repeats the same bounded context snapshot and asks for confirmation again.
- Clearing the chat or changing the authenticated session aborts pending work, clears messages and disables the context setting.
- Regular local/demo Send remains unchanged and does not receive conversation history.

## Files

- `src/features/chat/conversation-context.ts` — pure bounded context projection.
- `src/features/chat/__tests__/conversation-context.test.ts` — focused unit coverage.
- `src/features/chat/use-zakaria-chat.ts` — opt-in state, request snapshot, retry and clear/session handling.
- `src/features/chat/sendPolicy.ts` — forwards history only for explicitly selected staging-live requests.
- `src/components/ChatSection.tsx` — accessible checkbox and disclosure text.
- `src/App.tsx` — confirmation copy and UI wiring.
- `src/styles/rc32-tools.css` — responsive control styling.
- RC44 / RC90 workflow branch eligibility updated so the PR can enter the established checks.

## Verification

Added eight focused Vitest assertions across context projection and request encoding, covering:
1. User messages and live assistant replies are included while local demo replies, errors and loading messages are excluded.
2. The context window is bounded to the latest messages.
3. Message content is trimmed and capped.
4. Invalid limits and malformed input fail closed.
5. The source message array is not mutated.
6. Request encoding includes only user messages and live assistant replies, excluding demo/error/loading replies.
7. Request encoding keeps the latest twenty eligible messages.
8. Request encoding does not mutate the source history.

**Not yet executed:** Vitest, TypeScript, production build, browser interaction and hosted CI. The parent RC98 candidate already has unresolved GitHub runner-allocation failures; RC99 must not be described as passing until a working runner or equivalent complete environment executes the checks.

## Safety / release boundaries

- No provider key, model, billing, account, database, Edge Function or deployment setting changed.
- No new network endpoint or persistence mechanism added.
- The staging provider remains subject to its existing signed-in session, origin, rate-limit, timeout and server-side citation checks.
- No claim is made that live AI is configured or available.
- This is an isolated draft feature branch and must not be merged or deployed without full verification and explicit approval.
