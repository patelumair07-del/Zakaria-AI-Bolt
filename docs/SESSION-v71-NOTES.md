# v71 source-review handover

This package was developed during a synchronous ChatGPT session on 27 October 2026. The user requested an hour of focused work; actual tool execution was limited to this conversation and is not a guarantee of 60 uninterrupted minutes or any background job.

Source features: shared bounded public REST transport, per-account browser study note isolation, login identity cleanup and cross-tab session changes, saved-chat export, PostgreSQL quota trigger, app-level under-13 pause. Every changed pure TypeScript module was tested with isolated `tsc --strict` against a stubbed environment declaration; the entire React app is still unbuilt/unexecuted.

Safety warnings: data may be sensitive and unencrypted locally; no mosque information is invented; all religious answers need source scrutiny; no endorsement is assumed; no production migration has been applied.


## Extended review of server-side provider and Urdu safety (same session)

- Added bounded JSON provider response parser to protect the Groq secret-bearing request against redirects, unbounded output and slow-response-body timeouts. Tested with actual Web Streams mocks. Edge has NOT been deployed.
- Fixed source-unavailable timetable and events answers for explicit local requests in English, Urdu and Roman Urdu, returning fixed conservative text rather than asking the model to invent current details.
- Tightened PWA caching to public assets/icons instead of arbitrary image or script extensions; updated cache generation to clear earlier broad entries. Executed event-handler + network-response mock tests.
- The 10-million check total is predominantly generated/repeated boundary cases and does not certify religious accuracy or live production services.

- Additional classifier and timetable-boundary tests found potentially unsafe redirect/body-size behaviour and fixed it. The 20-chat quota and reviewer SQL were still not executed in PostgreSQL.

- Qur’an retrieval now limits upstream response bytes; added verified local-source fallbacks that distinguish general educational timing questions from current mosque-specific times.
