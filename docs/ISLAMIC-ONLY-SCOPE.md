# Zakaria AI topic boundary

Zakaria AI is intended to answer only about Islam, the Deen, Islamic worship and practice, Islamic ethics and history, and verified Zakaria Masjid/community information. It is not intended to be a general-purpose assistant for ordinary worldly topics such as weather, sports results, games, coding tasks, shopping, travel planning, generic homework, or general news.

## Enforcement

- `supabase/functions/_shared/topic-scope.ts` is the canonical deterministic topic gate.
- The chat UI applies the gate before calling the live provider or demo fallback.
- The `zakaria-ai-chat` Edge Function applies the same gate again before calling the AI provider or fetching live official-source context. This is the security boundary; the browser check is only for a fast user experience.
- Out-of-scope requests receive a short explanation and an invitation to reframe the question from an Islamic perspective.
- Short follow-ups such as “Why?” are allowed only when recent user history contains an in-scope Islamic question. Explicit worldly requests do not inherit scope from earlier religious discussion.
- Greetings are allowed so the assistant can respond naturally.
- Emergency and safeguarding language is exempted from the topic refusal so the user can receive immediate safety guidance. This does not make the assistant an emergency service.

## Limitations

This is a conservative keyword/pattern gate, not a semantic classifier. It can reject a valid Islamic question phrased without familiar Islamic terms, or allow an unusual question that happens to contain an Islamic term. Users should rephrase ambiguous requests explicitly, e.g. “What does Islam teach about…?” Continue to test multilingual wording, transliterations, adversarial prompts, and mixed religious/worldly requests. The system prompt also repeats the Islamic-only rule, but prompt instructions are not a replacement for the deterministic server gate.

## Verification

Run `npm run smoke:islamic-topic-scope` for dependency-free cases covering Islamic questions, greetings, follow-ups, safety exceptions, and out-of-scope worldly requests. The full Vitest suite and production build still need to run in an environment with dependencies installed. No live deployment or Supabase configuration was changed as part of this feature.
