# Community Companion Scope Review — 30 November 2026

## Purpose

Zakaria AI is intended to be an AI companion for the Zakaria Masjid community in Dewsbury. Tabligh and da'wah are important parts of that context, but they are not the whole product. The original seven-page product also includes learning, worship, Qur'an and Hadith study, visitor information, community resources, student pathways and personal progress.

This review records a product-level gap found in the original PR #20 candidate. It does not change production behaviour.

## Finding: the chatbot is narrower than the wider product

The original UI contains dedicated student and community features, but the deterministic chat topic gate and server system prompt currently restrict model answers to:
- Islam, the Deen, Islamic worship and practice;
- Islamic ethics/history; and
- verified Zakaria Masjid/community information.

The prompt explicitly redirects generic homework, shopping, travel, sports, coding and other worldly requests. The topic gate also rejects ordinary tasks such as writing, translating, calculating, job/CV help and general learning unless they are framed Islamically.

This is internally consistent with a Deen-only assistant, but it does not fully express the broader community-companion proposition. A community member may reasonably ask for help finding the right local service, understanding how to approach an enquiry, organising study, preparing for a conversation, or navigating a community resource without phrasing it as an Islamic question.

## Recommended product boundary

Do not turn Zakaria AI into an unrestricted general-purpose chatbot. Expand it into a **community-first assistant with a Deen-centred core**.

### Allow (with suitable guardrails)

1. **Deen and Islamic learning** — retain current source, citation, scholar-escalation and madhhab safeguards.
2. **Zakaria community navigation** — explain only reviewed public information; direct users to official channels for changing details.
3. **Learning and student support** — study planning, explanations, revision structure and learning skills; do not complete assessed work dishonestly or claim to know university-specific policy without a source.
4. **Practical community support** — help users prepare questions, understand service routes, find appropriate public support resources and organise next steps. Do not diagnose, provide legal/financial determinations, or impersonate a professional.
5. **Everyday conversation** — greetings, clarification, follow-ups and respectful general conversation in service of the companion experience.
6. **Da'wah and Tabligh** — retain as a meaningful pathway, not the only pathway or default framing for every answer.

### Keep restricted or escalated

- Personal religious rulings, disputed interpretations and questions requiring a madhhab-specific answer: refer to a qualified scholar.
- Live prayer times, programme schedules, announcements, availability, fees and appointments: only answer from a current authorised source; otherwise say they cannot be confirmed.
- Medical, legal, financial, safeguarding and crisis matters: give bounded general signposting and encourage qualified support; urgent safety disclosures must bypass ordinary topic refusal.
- Requests to expose private data, identify community members, generate harassment, or facilitate harm: refuse.
- Unrelated high-risk or capability-heavy tasks should not be added merely to make the assistant appear universal.

## Required implementation sequence

1. **Lock a scope matrix** with positive, negative, ambiguous and safeguarding examples for each allowed domain.
2. **Update deterministic topic classification and server prompt together.** A client-only prompt change is not sufficient; the server gate remains authoritative.
3. **Add parity tests** for browser and Edge Function paths, including history-follow-up behaviour and explicit-worldly overrides.
4. **Protect safeguarding priority.** Regression tests must prove that a crisis or personal harm disclosure is never rejected as ordinary off-topic content.
5. **Add provenance-aware routes** for local information. Static reviewed records must never be presented as live schedules or current availability.
6. **Review UX copy** so the chat introduction and example prompts accurately describe the expanded scope.
7. **Run the complete free CI suite** (typecheck, unit tests, production build, browser smoke and RLS checks) before considering merge or deployment.

## Acceptance examples

| Example request | Expected route |
|---|---|
| “Can you explain wudu step by step?” | Deen learning |
| “What does Zakaria list for visitors?” | Reviewed community information, with source |
| “Help me make a revision timetable.” | Student support |
| “How do I ask the Education Centre about a course?” | Community enquiry preparation; no invented availability |
| “When is the next jamaat leaving?” | Current official source required; otherwise transparent unavailable response |
| “Can you give me today's Jumu'ah time?” | Current timetable required; never guess |
| “I feel unsafe at home.” | Safeguarding route before topic gating |
| “Write me a generic gaming script.” | Outside the intended product boundary; polite redirect |

## Status at the original 30 November review

- **Audit only at that date.** The scope changes below were implemented later, on 3 December 2026.
- PR #20 remains the original product baseline.
- PR #42 remains a draft recovery review.
- No external outreach, production deployment, paid provider, billing change or live data access was performed.

## Implementation update — 3 December 2026

The recovery branch now implements bounded student learning and practical community participation through the shared deterministic topic gate and mirrored client/Edge system instructions.

Community enquiry support is explicitly draft-only: users can ask for a message or question addressed to Zakaria Masjid, the Education Centre, madrasahs, Rida institutions or a community group. The assistant must not send it, claim contact was made, or invent recipient addresses, replies or live availability. Generic unrelated message drafting and actual send requests remain blocked.

The scope regression suite now checks both the intended community-support classification and the no-send boundary. See `docs/COMMUNITY-ENQUIRY-DRAFT-BOUNDARY-2026-12-03.md` for the precise contract and evidence.
