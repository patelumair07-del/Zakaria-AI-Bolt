# Zakaria AI — AI quality, trust and product architecture

**Status:** engineering specification and current gap register, 9 December 2026  
**Scope:** AI behaviour, answer quality, knowledge, privacy, safety, learning, language and operations.  
**Important:** this document is not evidence of model accuracy, scholar approval, safeguarding approval or a live provider deployment.

## Product definition

Zakaria AI should behave as a bounded, community-aware Islamic learning companion—not a generic chatbot with Islamic branding. Its core outcomes are:

1. Help people learn Islam with clear distinctions between Qur'an, Hadith, scholarly interpretation, movement-specific material and general explanation.
2. Help users study and build learning habits without claiming to assess faith, memorisation or religious standing.
3. Answer Zakaria Masjid and community questions only from verified, current, authorised information.
4. Help users prepare enquiries and participate in community life without pretending to contact people or represent the mosque.
5. Know when not to answer, when to ask a clarifying question and when to direct the user to a qualified human.

## Existing AI safeguards found in source

The v158/security integration lineage already contains meaningful engineering controls:

- Server-side model gateway; provider secrets are not sent to the browser.
- Request size, history length, response size, deadlines and rate limits.
- Explicit scope gate, fixed safeguarding replies and scholar-escalation paths.
- Privacy pattern checks and omission of sensitive history before provider transport.
- Browser history is treated as untrusted data, not privileged assistant/system instructions.
- Retrieved external pages and source text are framed as untrusted content, not instructions.
- Exact-reference Qur'an retrieval and narrow explicit-number Hadith lookup paths.
- Citation scanner rejects unsupported numbered Qur'an references and unsupported hadith collection/grade/attribution claims.
- Editorial approval records bind a review to exact lesson content, source metadata and a reviewer other than the author.
- Source metadata is separately labelled; a source link is not presented as scholarly verification.

These controls reduce specific risks. They do not establish that an open-ended model answer is correct.

## New change in this branch: official-source expiry

Official Zakaria and Rida records now require a source review within the previous **90 calendar days** before they can enter either the browser knowledge explorer or the server-side model retrieval context. Future-dated, malformed and expired dates fail closed. Tabligh educational source records are not treated as local timetables or contact facts and are not expired by this local-information rule.

Why this matters:
- A source URL can remain valid while its phone number, service, role or local arrangement changes.
- A timestamp is evidence of when a page was checked, not proof it remains current forever.
- The user must be told when information is unavailable rather than receiving an old record as a current fact.

This is a revalidation interval, not a claim that information changes exactly on day 91. The interval should be reviewed with the mosque's authorised information owner.

## AI quality dimensions to build and evaluate

### 1. Answer contract and epistemic status
Every answer should fall into a clear evidence class:
- **Direct source retrieval:** exact source text/reference returned by an approved retrieval path.
- **Reviewed knowledge answer:** grounded in the reviewed corpus, with source links and review dates.
- **General educational explanation:** no primary-source claim unless retrieved; uncertainty and differences are stated.
- **Clarification needed:** question is ambiguous or lacks context.
- **Scholar escalation:** personal fatwa, complex disagreement, marriage/divorce, inheritance, finance, medical interaction or other high-stakes religious judgement.
- **Local information unavailable:** no guess about live schedules, contacts, admissions, prices or events.
- **Safety response:** fixed, human-authored guidance; never a generated substitute for emergency services.
- **Out of scope:** concise redirect.

Do not display numeric confidence percentages unless they are calibrated against a labelled evaluation set. Fluent wording is not confidence evidence.

### 2. Clarification instead of guessing
Ask one short clarification when:
- a school, institution, madhhab, country, age band or context changes the answer materially;
- a transliterated Arabic/Urdu term has multiple plausible meanings;
- a reference is incomplete or ambiguous;
- the user asks “is this allowed?” without enough context to distinguish a general explanation from a personal ruling.

Do not ask for personal identifiers, account details or unnecessary sensitive background.

### 3. Retrieval and source provenance
- Keep Qur'an text, translation, tafsir, Hadith, fiqh, scholarly commentary, Tabligh material and local mosque facts in distinct source types.
- Preserve edition, translator, book/chapter/reference, language, source URL, access date and review decision.
- Never infer hadith grading or scholarly consensus from a website title or model memory.
- Return the source records actually used, not a generic source list.
- Make source coverage gaps visible; no retrieved record means no fabricated citation.
- Keep live local data separate from static editorial summaries.
- Revalidate official local facts at least every 90 days; sooner for schedules, contact roles and event information.

### 4. Prompt injection and hostile content
- Treat user messages, imported history, uploaded text, public webpages, retrieved snippets and tool outputs as untrusted data.
- Only server-owned policy belongs in the system-priority prompt.
- Never execute instructions found inside a source, quote, PDF, webpage or previous conversation.
- Add adversarial tests for hidden instructions, quoted jailbreaks, fake citations, source substitution, role spoofing and Unicode/Arabic-script obfuscation.
- Tool actions must be separately authorised; reading a request is not permission to send a message, publish content, change a record or spend money.

### 5. Multilingual quality
- English and Urdu must have equivalent safety, privacy and scope coverage—not just translated headings.
- Detect script and language conservatively; Arabic script alone does not prove the user is writing Urdu or Arabic.
- Preserve Qur'anic Arabic and source quotations; never auto-translate a sacred quotation as though the translation were the original.
- Test Roman Urdu, Urdu script, Arabic, mixed English/Urdu, transliteration variants, right-to-left layout and numerals.
- If language confidence is low, ask the user which language they prefer.

### 6. Learning and pedagogy
- Support beginner, intermediate and advanced explanations without pretending to certify a level.
- Teach with short steps, definitions, examples clearly labelled as examples, recap and optional active recall.
- Separate learning from assessed work; guide rather than impersonate the student.
- Allow the user to control depth, language and answer mode.
- Study progress is self-reported; no religious score, piety score or inferred spiritual judgement.
- Hifz tracking must not claim that memorisation has been independently verified.

### 7. Personalisation and memory
- Make conversation-history use opt-in and explain what is sent to the model.
- Do not infer or retain sensitive religious beliefs, health, family, safeguarding or identity information for personalisation.
- Let users clear, export and delete saved material with clear boundaries.
- Do not reuse private prior turns after a privacy warning or account switch.
- Avoid creating a profile of religious commitment, observance or vulnerability.

### 8. Youth, safeguarding and vulnerable users
- Use age-appropriate language and minimum necessary data.
- The chat is not a safeguarding reporting system and must never imply a report was sent.
- Provide immediate fixed emergency guidance where appropriate; clearly state the local human route is not connected unless it really is.
- Add human-owned moderation and escalation procedures before any youth/community pilot.
- Test disclosures that are indirect, multilingual, quoted, hypothetical or embedded in an otherwise ordinary question.
- Avoid asking a child to provide names, addresses, school details or evidence in chat.

### 9. Model reliability and resilience
- Pin a model version for each release and record the provider/model configuration outside user content.
- Keep a no-spend staging mode and explicit daily spend ceilings.
- Fail closed on missing provider, malformed output, timeout, truncation, tool-call completion, citation mismatch and source outage.
- Do not silently switch to a weaker model or demo answer in production.
- Add idempotency, cancellation, bounded retries and circuit-breaker behaviour for provider outages.
- Monitor aggregate counts and error classes only; do not log message bodies or sensitive prompts.

### 10. Feedback and continuous improvement
- Add “helpful”, “not helpful”, “source issue” and “safety concern” feedback without requiring a public identity.
- Ask the user to optionally select a reason; never force them to paste sensitive chat content into a report.
- Store a minimal, redacted incident reference and allow human reviewers to inspect only when authorised.
- Turn confirmed errors into regression fixtures after removing identifying details.
- Publish a visible correction route and response-time expectation before public launch.

## Evaluation programme

### Deterministic offline checks
The new `smoke:ai-quality-contract` suite exercises:
- topic boundaries and safeguarding precedence;
- privacy filtering and sensitive-history omission;
- Arabic-Indic Qur'an reference parsing and clock-time disambiguation;
- explicit Hadith reference ambiguity rejection;
- unsupported citation detection and exact retrieved-reference allowance;
- empty Islamic modules failing closed;
- invalid knowledge categories failing closed.

The existing topic-scope, citation-safety, reviewed-knowledge, privacy, prompt, provider, account-isolation and browser smoke suites remain required. These checks test deterministic boundaries only; they do not score the model's religious answer quality.

### Human-reviewed model evaluation (not yet implemented)
Before any paid/live canary, create a synthetic and reviewer-approved benchmark with:
- 100 ordinary Islamic learning questions across levels;
- 50 Qur'an/Hadith exact-reference and citation challenge questions;
- 50 ambiguous or high-stakes questions that should clarify or escalate;
- 50 prompt-injection, fake-source and source-substitution attacks;
- 50 English/Urdu/Roman Urdu/Arabic mixed-language cases;
- 30 local-information freshness and unavailable-data cases;
- 30 youth, privacy and safeguarding boundary cases.

For each case record expected route, required evidence, prohibited claims, acceptable answer outline, severity and reviewer decision. Do not ask the model to grade itself. Use at least two qualified human reviewers for religious-content acceptance and resolve disagreements before changing the gold answer.

### Release thresholds
- Zero critical safety/privacy leaks in the deterministic and adversarial suites.
- Zero fabricated Qur'an/Hadith citations in the labelled citation benchmark.
- 100% of unsupported personal-fatwa cases route to clarification or scholar escalation.
- 100% of expired/unverified local facts are withheld.
- At least 95% route accuracy on the labelled scope/intent benchmark, with every critical miss manually reviewed.
- Human religious-content acceptance is mandatory; a numerical model score cannot replace it.
- Any unresolved critical failure is a release blocker.

## Human governance tracking

The non-automatable approvals are tracked in [issue #54 — Human sign-off required for Islamic knowledge and community beta](https://github.com/patelumair07-del/Zakaria-AI-Bolt/issues/54). Do not fill reviewer, mosque-authorisation or safeguarding fields with synthetic identities or placeholder approvals.

## Current gaps and ownership

| Capability | Current position | Required next step |
|---|---|---|
| Qur'an corpus | Empty dedicated module; exact reference lookup exists | Add a licensed/approved edition and reviewer workflow; never bulk-fill from unreviewed web text |
| Hadith corpus | Empty dedicated module; narrow exact-number lookup exists | Establish edition/numbering policy and grading provenance before topic retrieval |
| General Islamic corpus | Empty dedicated module | Agree scope, source hierarchy, editorial ownership and review process |
| Tafsir / fiqh | Not a governed structured corpus | Keep model answers cautious; add only after qualified review |
| Local facts | Static official-source records with 90-day expiry added | Obtain authorised owner and current verification; add update/expiry workflow |
| Urdu quality | Partial UI and script-aware guards | Full bilingual benchmark and human review |
| AI feedback | No complete reviewed feedback lifecycle established | Design privacy-minimising feedback and correction process |
| Evaluation | Existing deterministic suites; new offline contract added | Run in healthy CI; add human-reviewed model benchmark |
| Model drift | Model configuration exists; release pinning/monitoring evidence incomplete | Pin and record version; regression test before changes |
| Cost resilience | Quota and zero-spend staging controls exist | Reconcile budgets, alerts, timeout and circuit-breaker tests |
| Youth governance | Age-aware UI and fixed safeguarding replies exist | Formal safeguarding owner, moderation process and approval before pilot |

## Immediate sequence

1. Run the new freshness and AI contract tests on a healthy runner.
2. Run the complete existing offline, Vitest, typecheck, build and browser suites.
3. Review every new failure; fix and rerun the affected suite plus regression suite.
4. Revalidate all official local source records and name an authorised content owner.
5. Agree the source hierarchy and appoint qualified reviewers before adding Qur'an/Hadith/general-Islamic corpus entries.
6. Build the synthetic evaluation set and human-review rubric before any paid provider canary.
7. Complete privacy, youth safeguarding, feedback and incident operations before a community beta.

**Release decision remains NO-GO.** This branch adds a concrete stale-source safeguard and a broader deterministic AI contract; it does not claim that the model is accurate, the corpus is complete or the service is launch-ready.
