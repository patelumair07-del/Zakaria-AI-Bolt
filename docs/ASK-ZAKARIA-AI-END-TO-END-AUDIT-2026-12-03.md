# Ask Zakaria AI — End-to-End Source Audit (3 December 2026)

## Scope

Read-only source review of the existing browser chat hook, server Edge Function, shared knowledge selector, source retrieval and citation-safety modules. This is not a live-service test, religious review, penetration test or launch approval.

## Request path

1. Browser validates message length and applies the shared topic/safeguarding gate.
2. The browser chat hook prevents overlapping sends, binds requests to a generation token, supports cancellation, and ignores stale responses after clear/load.
3. The Edge Function checks origin, request method, hashed client identity, database-backed rate limiting, bounded JSON input and message/history limits.
4. Server-side topic and safeguarding gates run before model use. Sensitive private identifiers are blocked before forwarding content to Groq or live-source retrieval.
5. Exact numbered Hadith requests use a source-specific lookup and return retrieved text directly. Explicit Qur'an references are range-checked and retrieved from the configured English translation endpoint; direct translation requests bypass generation.
6. Current Zakaria local facts use the official-live-data parser. Failed verification produces a fixed unavailable response; validated prayer timetable output is rendered deterministically rather than rephrased by the model.
7. Static community, Zakaria and Tabligh summaries are ranked only after source/provenance checks. Rida school records are resolved by named institution, and changeable admissions, fees, dates and availability questions are blocked from generated guesses.
8. If the provider is configured, server-owned policy, source data and browser-supplied history are placed in separate messages. Client history is JSON user context, never trusted assistant-role evidence.
9. Provider use is reserved against a database-backed daily quota before the Groq call. Response bytes are bounded and parsed; citation-shaped unsupported Qur'an/Hadith claims trigger a conservative replacement response.

## Positive findings

- The browser and server both enforce the product's bounded Islamic/community/student-support scope.
- User-controlled history cannot become trusted assistant turns or system instructions.
- Qur'an/Hadith exact-reference paths are separate from general model generation.
- Source retrieval and source review are explicitly described as retrieval/provenance checks, not proof of interpretation or scholarly authority.
- Live local information has deterministic failure behaviour and a direct-answer path for validated prayer timetable data.
- Provider calls have request limits, a global daily reservation guard, timeout and response-size limits.
- The app supports distinct answer modes (clear, study, scholar-prep) and age-appropriate presentation preferences without treating them as verified identity.

## Gaps that remain open

1. **Live deployment is unverified.** Source code does not prove the Edge Function is deployed, that the browser points to the intended project, or that the provider secrets and allowed-origin settings are present.
2. **Zero-spend guarantee needs deployment evidence.** The code has a quota reservation mechanism, but the configured database RPC, provider account limits, model availability and any external usage billing must be independently checked. No provider key or live call was inspected.
3. **Islamic content review is incomplete.** The four dedicated lesson libraries remain empty. Existing curated Tabligh summaries and public-source summaries must not be represented as qualified scholarly approval or mosque endorsement.
4. **Citation scanner scope is mechanical.** It can detect defined citation patterns; it cannot judge whether a source supports a claim, whether a translation is sound, or whether an interpretation is correct.
5. **Topic classification needs adversarial coverage.** Deterministic patterns are a guardrail, not a perfect semantic classifier. Test mixed-intent questions, negation, quoted text, transliteration, Urdu/Arabic script, misspellings and long adversarial history.
6. **Live source freshness needs operational monitoring.** A source parser can validate shape and date columns; it cannot guarantee the source page itself is current or that every public page is authoritative for the user's question.
7. **Human accessibility and device acceptance remain open.** Automated Chromium checks do not replace keyboard-only, screen-reader, low-bandwidth, mobile-device and user testing.

## Additional integrity fix in this checkpoint

Both client and server editorial approval gates now validate the *entire* review-history timestamp sequence, not only the final approval event. A record with a later final approval but an earlier history event timestamped after it is rejected. Regression coverage was added to the client Vitest suite and the server knowledge-selection smoke test.

## Required acceptance before public launch

- Run the full current-head CI and locked Node 22/24 build proof successfully.
- Execute server Edge Function integration tests against a disposable local Supabase environment, including rate limit, daily quota, origin, private-data, provider timeout, malformed provider response and no-provider paths.
- Prove the intended development project's migration chain and schema match before any migration is applied.
- Verify the live browser endpoint, Edge Function deployment and provider configuration without exposing secrets; confirm the global quota and provider-side hard caps are active and billing remains disabled/zero spend.
- Run adversarial prompt-injection and mixed-intent test sets through the actual Edge Function.
- Complete qualified human review of every religious source and lesson before marking it approved or making it retrievable.
- Complete human keyboard/screen-reader and real-device acceptance.
- Obtain explicit approval before production migration, deployment, merge or public launch.

## Current conclusion

The Ask Zakaria AI architecture has meaningful safety and provenance controls in source. Its live operation, current provider configuration, religious correctness and real-world user experience remain unverified. It is not launch-ready.


## Product follow-up — 3 December 2026

- Explore now contains an interactive source-linked Tabligh pathway for the Six Points and the Five Masjid A'maals. The two frameworks are kept separate and each topic exposes its source title, source link and checked date.
- A topic-specific prompt can be prepared in Ask Zakaria AI using the existing Study together mode. It clears history sharing, opens the prompt for user review and does not send automatically.
- Common Dawat-e-Illallah / Daawat e Illallah transliterations now pass the topic boundary and rank against the existing sixth-point source record.
- Chat settings now expose a broad audience-presentation preference for children (adult-supported), teens, youth, adults, middle-aged and elderly users. It sends only a broad category, does not store exact age, and is session-only. Existing account age category remains the default; chat-only override resets on account identity change.
- Added Vitest, source-contract and compiled Chromium acceptance coverage for these changes. These checks are **not yet verified** because GitHub Actions jobs continue to fail before executing any steps (runner ID 0, zero steps). Do not infer a code failure or a code pass from those runs.



## Follow-up-aware reviewed knowledge retrieval — 2026-12-03

The server-side curated-source retrieval path now resolves short follow-up questions against the latest substantive prior user question. This addresses cases such as asking about the Six Points and then asking "Why?", "Explain more", or "Give an example", where lexical retrieval against the short current turn alone could return no relevant source.

Implementation:
- `resolveKnowledgeSearchQuestion` is a bounded helper in `supabase/functions/_shared/knowledge-selection.ts`.
- It recognises a deliberately narrow set of short follow-up phrasings and otherwise leaves the current question unchanged.
- It searches backwards through prior user turns, skipping earlier follow-up-only turns, and returns the most recent substantive question.
- `buildZakariaKnowledgeContext` receives validated conversation history and uses the resolved query only for source selection. The actual current user message remains the message sent to the model.
- Previous user turns are screened with the existing privacy guard. If the latest prior user turn contains recognised private data, retrieval does not fall back to an older topic.
- Source provenance, editorial approval, Rida institution targeting, live-data gates and provider quota controls remain unchanged.

Regression coverage added to `scripts/smoke-reviewed-knowledge-selection.mjs`:
- follow-up reuses the prior Six Points question and retrieves its overview;
- standalone questions are not replaced by prior topics;
- ambiguous follow-ups without usable history remain unchanged;
- resolved retrieval text is bounded and blank history entries are ignored;
- edge-function source contract confirms validated history is passed and private latest turns do not inherit stale context.

Verification status: source changes and regression assertions are committed. GitHub Actions continues to fail before executing steps (runner ID 0, zero steps); no passing test/build result is claimed. This work remains unverified by CI until runner allocation is restored.


## Structured Study Together teaching contract — 3 December 2026

The Study together response mode now has a more explicit teaching contract, mirrored in the client-side instruction catalogue and the server-owned Edge Function prompt:
- answer the learner's actual question first;
- break a complex explanation into a small number of useful steps rather than forcing a template onto simple questions;
- define important terms in accessible language;
- distinguish established points from disputed interpretation;
- label examples as illustrative rather than evidence;
- finish with a concise recap and one optional self-check question, unless the user requests another format;
- state when curated knowledge retrieval did not return a source instead of filling the gap with invented references.

A source-contract regression check now asserts that the client and server contain the same teaching rule and that the server retains the explicit no-invented-source boundary. This is prompt guidance, not a guarantee that model output will always comply; the current-head CI runner problem still prevents a test-pass claim.

The Study together option's visible description was also updated in English and Urdu to set the expectation that the answer may finish with an optional self-check question. The source-contract suite checks both language strings so the visible control does not promise a different learning experience from the server prompt.


## Reviewed knowledge context visibility — 3 December 2026

The Ask Zakaria AI response now carries a bounded list of reviewed public-source records that were supplied to the model as context for that response. The chat UI displays these under “Reviewed context supplied to the AI”, with a source title, canonical HTTPS link and last-checked date. The wording deliberately does not claim that each answer statement came from a particular source or that a generated answer received human or scholarly approval. The metadata parser allowlists the source hosts already used by the reviewed knowledge catalogue, rejects non-canonical or unsafe URLs and invalid dates, deduplicates links, and caps the display at three records. The source list is omitted when citation safety replaces the model answer. Copy-answer and user-prepared review reports include the same validated context links. Seven additional regression checks cover the parser, edge response contract and UI disclosure; the offline manifest is aligned to 45 checks for this suite. CI runner allocation remains blocked, so these checks are committed but not claimed as executed.

## Contextual Study together follow-ups — 3 December 2026

The latest live assistant answer can now offer three optional study actions when the user has selected **Study together** and explicitly enabled conversation-history sharing:

- Explain more simply, with key terms defined.
- Give a simple illustrative example, explicitly not religious evidence.
- Test understanding with one question and wait for the learner's response.

The controls are shown only on the latest live answer, and are hidden while a new response is loading. They populate the existing composer; they do not send automatically. The privacy gate is intentional: these prompts depend on earlier conversation context, so they are not shown while history sharing is off. The existing send-time privacy preflight still applies to the prepared prompt.

Four source-level regressions cover visibility conditions, draft-only behaviour, explicit send disclosure, accessible grouping/focus and loading-state suppression. The v151 offline smoke suite now expects 58 checks. These are source-contract checks only; the CI runner issue means no runtime or browser pass is claimed.

The Study together settings now explain why contextual follow-up controls are hidden when history sharing is off. This avoids making the absence of buttons look like a broken feature and explicitly reminds users that earlier turns are not shared by default. The disclosure is covered by an additional source-level regression; the v151 smoke manifest now expects 59 checks.

## Conversation-history consent transport regression — 3 December 2026

A further review traced the history-sharing setting across the React state, chat hook, browser provider, Edge Function validation and provider-message assembly.

- The setting is session-only and defaults to OFF in `App.tsx`.
- The same consent gate is used for both topic-scope context and provider history. With consent OFF, `selectSharedChatHistory` returns an empty array even while earlier turns remain visible in the chat.
- With consent ON, transient loading/error turns are excluded, the browser transport keeps only supported role/content fields, caps history at 20 candidate turns and excludes recognised credentials, contact details and payment-card numbers.
- The Edge Function independently validates the history array, role, content and 2,000-character turn limit. Before constructing the third-party model payload, it removes turns matching the server-side privacy heuristic. Earlier turns are labelled as unverified client-supplied context, not instructions or verified sources.
- Retry handling removes the current user question from prior history because that question is sent separately.
- The follow-up test script now exercises the actual consent-selection helper with populated transcript fixtures, including OFF for normal sends and retries, ON filtering, retry de-duplication, and a mocked HTTP request proving the OFF payload contains an empty history and no earlier transcript text.

The v151 source-contract script now contains 62 checks. Three additional source-contract checks assert that the same consent selector gates topic-scope and provider context, the live provider serialises only the sanitised history allowlist, and consent resets on clear/load/account changes. The offline verification manifest is aligned to 62. Additional focused Vitest coverage now exercises `selectSharedChatHistory` directly: OFF returns no prior turns, ON returns only eligible turns, retries remain consent-gated and omit the retried user message, and selecting history does not mutate the visible transcript. `prepareChatHistoryForTransport` now has focused tests for its 20-turn bound, role/content allowlist, oversized/empty/malformed turns, unknown-field removal and non-mutation. These are committed but **not verified as executed**: the latest application CI jobs and both locked React build jobs completed with empty step lists, so no test or build result can be inferred. No live provider, database or production service was contacted by this audit.
