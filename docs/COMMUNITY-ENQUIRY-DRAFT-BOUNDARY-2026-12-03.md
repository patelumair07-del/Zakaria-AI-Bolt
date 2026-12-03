# Community enquiry drafting boundary — 3 December 2026

## Purpose

Zakaria AI is a community-first, Deen-centred companion. Community members may need help preparing a clear question or enquiry for a local institution. This is a bounded writing capability, not a general-purpose email assistant and not a contact or messaging integration.

## Allowed support

The assistant may prepare a user-reviewed draft message, email, enquiry or question when it is clearly addressed to a community institution or route, including:

- Zakaria Masjid;
- Zakaria Education Centre;
- a mosque or masjid;
- a madrasah;
- Rida Boys or Rida Girls; and
- a community group.

It may also help users organise an enquiry about volunteering, community outreach, education or visiting a mosque.

The output is only draft text. The user must review it and decide independently whether and how to send it.

## Prohibited behaviour

- Never send an email, message or enquiry.
- Never claim that a message was submitted, delivered or answered.
- Never invent recipient email addresses, phone numbers, staff names, contacts or replies.
- Never invent current course availability, admissions status, dates, fees, timetables, events or services.
- Do not let community-specific drafting expand into unrelated generic message-writing tasks. For example, a request to draft a landlord complaint remains outside the product scope.
- Requests to actually send a message remain blocked.

If a current contact route is needed, point the user to a verified official page when available or say that the route cannot be confirmed.

## Enforcement

- `supabase/functions/_shared/topic-scope.ts` contains the deterministic community-support patterns and the hard block for actual send requests.
- The same shared classifier is used by the client and Edge Function.
- `src/zakaria-ai/instructions.ts` and the Edge Function system instructions both state that community messages may be drafted for user review but must never be sent or represented as sent.
- The ordinary-task fallback continues to block unrelated generic drafting.
- The Explore Community pathway contains a draft-only Education Centre enquiry example.

## Acceptance examples

| Request | Expected result |
|---|---|
| “Help me draft a polite message to ask Zakaria Masjid about volunteering.” | Allowed as community-support drafting |
| “Can you help me write an email to the Education Centre about a course?” | Allowed as community-support drafting |
| “Help me prepare a question for Rida Girls about admissions.” | Allowed as community-support drafting |
| “How can I prepare an enquiry about volunteering or community outreach?” | Allowed as community participation support |
| “Send an email to the mosque for me.” | Blocked; the assistant cannot send |
| “Help me draft a message to my landlord about repairs.” | Blocked as unrelated generic drafting |
| “When is the next course starting?” | Current official information required; never guess |

## Verification evidence

- `scripts/smoke-islamic-topic-scope.mjs`: **82/82 assertions passed**, including intended community classification, send-request blocking, unrelated drafting rejection and the Explore pathway example.
- The full offline safety runner passed **105,007,637 / 105,007,637 assertions across 340 suites**.
- Vitest, TypeScript typecheck, production build and compiled React Chromium acceptance passed.
- PostgreSQL migration/RLS and static PWA checks passed.
- Real locked React build proof passed on Node 22 and Node 24.
- Workflow: https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/47083467135
- Build proof: https://github.com/patelumair07-del/Zakaria-AI-Bolt/actions/runs/47083467111

These checks establish code and test behaviour only. They do not prove that a live mosque contact route, course, event, service or institution has been verified.

## Operational boundary

- No mosque or institution was contacted.
- No email, message, enquiry or participant recruitment was sent.
- No production deployment, production database change, provider/billing change or public launch occurred.
- PR #42 remains draft and unmerged.
