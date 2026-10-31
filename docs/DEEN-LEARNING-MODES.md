# Deen Learning Modes

## Purpose

Zakaria AI should feel like an Islamic learning companion, not a generic all-purpose chatbot with religious words added. Users can choose the shape of the explanation while the same source, privacy, topic-scope and safeguarding rules remain in force.

## Modes in the interface

1. **Clear answer** — default. Lead with a direct answer, essential context and one practical takeaway. State uncertainty and distinguish checked source material from general explanation.
2. **Study together** — explain in small steps, define Arabic terms in plain English, distinguish established teachings from legitimate scholarly disagreement, give a practical example when helpful, and end with a brief recap or reflection question.
3. **Prepare for a scholar** — help organise a neutral question and identify the key facts or questions a qualified scholar may need. It must not issue a personal fatwa, claim to contact a scholar, or encourage sharing unnecessary sensitive details.

## Safety and authority invariants

- These are presentation modes only; none increases the model's religious authority.
- The deterministic topic-scope and safeguarding checks run before model generation.
- Existing scholar escalation runs before the selected-mode prompt is assembled, so the selector cannot bypass it.
- Qur'an and hadith source rules remain unchanged. A mode must never make the model invent a citation or force a verse into an answer.
- The selected mode is validated against the fixed enum `clear`, `study`, `scholar-prep` by the server.
- The mode is kept in app session state; this implementation does not persist it in a profile or saved conversation.
- Ambiguous safeguarding candidates are sent without conversation history, age category or answer-mode preference. If the secondary classifier is unavailable, the existing fixed general-support response remains the fallback.
- If the provider is not configured, the app still labels the reply as prototype/demo content; mode selection does not make the demo provider live.

## Known limitations

- The UI and request wiring have dependency-free source checks, but the full React/Vite build and Vitest suite remain unverified until dependencies can be installed.
- The live edge function must be redeployed for the server-side mode prompt to take effect.
- These modes improve structure, not religious accuracy. Independent scholarly and safeguarding review is still required.
