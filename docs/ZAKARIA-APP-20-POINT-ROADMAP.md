# Zakaria Masjid app — original 20-point roadmap and readiness map

This is a practical scope map for the 20 requested ideas. “Source foundation” means code or UI foundations exist; it does not mean a live mosque integration has been approved or tested. Live data must come from an authorized official source and must fail visibly rather than be guessed.

## Phase 1 — trusted essentials and launch safety

| # | Requested feature | Current state | Next concrete step / release gate |
|---:|---|---|---|
| 1 | Live Jama'at timetable sync | **Not integrated** | Obtain written permission and stable official feed/API access from Zakaria Masjid or its timetable provider; confirm who owns updates and how changes are audited. Do not use astronomical calculations as a substitute for jama'at times. |
| 2 | Deobandi/Hanafi RAG corpus | **Partial foundation** — curated Zakaria service records and Islamic topic guardrails exist; not a vetted fiqh corpus | Get rights-cleared source texts, named scholarly reviewers, edition/page metadata, review dates and an approved retrieval policy before ingesting books or fatawa. |
| 3 | Fatawa deflection | **Partial foundation** — complex/personal rulings are directed to qualified scholars | Add explicit UI routing and an approved contact path for the Imam / Dewsbury Shariah Council; verify the correct official contact details before publishing. |
| 4 | Arabic honorifics and etiquette | **Source foundation implemented** | Conservative idempotent assistant-prose formatter and 15 regression checks added. It avoids user/error text, separate source panels, quoted text, Markdown blockquotes, code and URLs. Human review of wording and real UI rendering still required. |
| 5 | Offline prayer calendar | **Not available yet** | After item 1 is authorized, cache a dated, signed/versioned monthly timetable locally with last-updated time and clear stale-data warning. Never fabricate offline times. |
| 6 | English/Urdu toggle | **Not implemented** | Introduce locale state and translation catalog; human-review religious Urdu and all timetable/legal labels before release. |
| 7 | Live khutbah audio | **Not integrated** | Obtain the official stream URL, rebroadcast permission, fallback behaviour and accessibility requirements. Do not embed guessed Mixlr URLs. |
| 8 | Madrasah portal | **Partial source records** — service knowledge records exist | Confirm official term dates, closure notices, enrolment links and which details are public; publish reviewed data with owner and review date. |
| 9 | Janazah alerts | **Not implemented** | Admin-only publishing, explicit confirmation, expiry time, correction/cancellation flow and consent-aware push subscriptions; never generate an alert from AI. |
| 10 | Ramadan hub | **Not implemented** | Build only after authorized local timetable and announcement feeds exist; use mosque-approved Sehri/Iftar, Taraweeh and Eid information, with source timestamps. |

## Phase 2 — mobile experience and safe engagement

| # | Requested feature | Current state | Next concrete step / release gate |
|---:|---|---|---|
| 11 | Progressive Web App | **Source foundation implemented** | Manifest, icon, production-only service worker and offline app-shell fallback added. Still needs dependency-backed build, installability audit and real browser/offline tests. |
| 12 | Zero-storage chat privacy | **Partial** — chat is not auto-saved by default; optional account-based saved chats exist | Make the choice explicit: guest ephemeral mode vs user-requested saved history. Audit browser caches, analytics, logs, provider retention, backups and privacy notice; “no-store” headers alone do not establish GDPR compliance. |
| 13 | Intent-based logistics routing | **Partial foundation** — live-source parsers exist, but no complete deterministic intent router | Route timetable/event intents to approved structured data and bypass generative answers; show “unavailable” when official data is stale or missing. |
| 14 | Persistent bottom navigation | **Not implemented** — current header navigation exists | Add an accessible mobile bottom bar for Home, Chat, Timetable, Streams and Donate only as each destination is real; safe-area padding, focus states and screen-reader labels required. |
| 15 | App-store compliance | **Not applicable to a store release yet** — currently a web app concept | Complete privacy/data map, child-safety review, account deletion, permission rationale and Apple/Google policy review before native wrappers or store submission. |

## Phase 3 — funds, notifications and community services

| # | Requested feature | Current state | Next concrete step / release gate |
|---:|---|---|---|
| 16 | Split-fund donation gateway | **Not implemented** | Obtain trustee-approved fund definitions, verified charity/payment accounts, fee/refund process, reconciliation and safeguarding. Never route money based on AI output. |
| 17 | Priority push notifications | **Not implemented** | Requires approved publisher roles, opt-in/subscription management, expiry, audit trail and a correction channel. Start with verified Eid/time-change announcements only. |
| 18 | Sisters’ section updates | **Partial source knowledge only** | Have mosque administrators confirm women's facilities, entrance directions, access and event arrangements; never infer availability or expose sensitive personal information. |
| 19 | Q&A bookmarks/export | **Partial** — saved conversations exist for signed-in accounts | Add explicit bookmark/export for generic reviewed answers, strip account metadata, retain citations and remind users that saved AI explanations are not personal fatwas. |
| 20 | Moderated community noticeboard | **Partial source records** — no live noticeboard feed | Build an admin-reviewed feed with submitter permissions, expiry dates, moderation/audit history, reporting and anti-spam controls. Do not let the model publish notices. |

## Safety and dependency order

1. Confirm mosque ownership, official source access and named administrators first.
2. Establish the religious review process and approved source corpus before expanding RAG or displaying fatwa-like content.
3. Build deterministic timetable/event routing and offline dated data before Ramadan countdowns or time-change push alerts.
4. Build a moderation/approval pipeline before Janazah alerts or community notices.
5. Complete privacy, child-safety, payment and security reviews before collecting push tokens, handling donations, or claiming compliance.
6. Require a dependency-backed production build, browser tests, live integration tests in a non-production environment, and successful disposable-database CI before release.

## Product guardrails

- Do not claim exact jama'at times, Janazah details, women's facility availability, class schedules, stream URLs or payment destinations until confirmed by the responsible official source.
- Show source, last-updated time and stale/unavailable states for changing information.
- Keep Islamic evidence and rulings independent of a user's age; age only changes explanation style.
- Keep user-requested saved history separate from ephemeral chat. Do not claim “zero storage” or GDPR compliance without a full data-flow review.
- Treat the current PWA work as an app-shell foundation, not an offline AI or offline timetable implementation.


## Extension roadmap

The additional 15 requested features (items 21–35), including hyper-local logistics, Hijri adjustment, Tajweed audio, Imam queue, child progress, accessibility, Gift Aid and audit logging, are tracked in `docs/ZAKARIA-APP-15-POINT-EXTENSION.md`. They remain separate so the original 20-point commitments and their statuses stay readable.
