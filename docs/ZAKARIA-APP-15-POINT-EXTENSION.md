# Zakaria AI Companion — 15-point extension roadmap

This extension records the additional hyper-local, educational, accessibility, and administrative requirements. These are product requirements, not claims that the live integrations already exist. Any status marked **design only** requires implementation, review, and test evidence before release.

## Hyper-local and logistics

| # | Feature | Current status | Safe implementation gate |
|---:|---|---|---|
| 21 | Savile Town parking / traffic advisories | Design only | Use an approved traffic source or a human-published notice with source, area, timestamp, expiry, and correction path. Friday timing alone must not imply a live congestion event. Route advice must use a maintained map/routing provider and avoid unsafe shortcuts. |
| 22 | Vetted halal and community directory | Partial foundation | Start with mosque-approved listings and public contact details; record owner, source URL, verification date, postcode/service area, and expiry. Do not imply halal certification without evidence. |
| 23 | Admin Hijri date adjustment | Design only | Store an auditable global offset limited to -2..+2 days, with effective date, editor, reason, approver, and change history. Clearly label local mosque declaration; do not silently alter historical records. |
| 24 | Weather-adaptive reminders | Design only | Use a licensed weather source and only publish general safety prompts after threshold and copy review. Never claim courtyard/entrance conditions without a human-confirmed notice. Weather API failure means no weather-specific claim. |

## AI and education

| # | Feature | Current status | Safe implementation gate |
|---:|---|---|---|
| 25 | Tajweed / pronunciation audio | Design only | Use rights-cleared recordings from named qualified reciters/teachers, with surah/ayah or dua references and reviewed playback metadata. Do not synthesize Qur'anic recitation as if it were a qualified reciter. |
| 26 | Ask-the-Imam secure queue | Partial deflection foundation | Add authenticated, role-restricted intake; explicit consent; data minimisation; private storage; status tracking; scholar response attribution; retention/deletion rules; and an emergency/personal-data warning. Anonymous submission must be genuine, not merely omit the user's name while retaining identifiers. |
| 27 | Children's Madrasah tracker | Design only | Child records require verified guardian relationship, staff roles, per-child RLS, audit trail, safeguarding review, minimal progress fields, retention policy, and parent access/correction controls. No public child profile or leaderboard. |
| 28 | New Muslim / revert learning mode | Design only | A user-controlled preference changes explanation style only. Use reviewed plain-English definitions; do not alter religious evidence or assume the user's background. |

## Accessibility and in-masjid etiquette

| # | Feature | Current status | Safe implementation gate |
|---:|---|---|---|
| 29 | Silent-mode prompt | Design only | Web apps cannot reliably toggle Do Not Disturb or silently geofence. Start with an optional, dismissible reminder; any location permission must be explicit and justified. Never change device sound settings without supported OS permission and clear consent. |
| 30 | High contrast and large text | Partial foundation | Add accessible theme and text-size controls, ensure contrast ratios, keyboard focus, zoom/reflow, reduced-motion support, and screen-reader testing. User preference should be local and reversible. |
| 31 | Low-bandwidth audio fallback | Design only | Use an official audio-only stream with adaptive bitrate or a lower-bitrate approved rendition, visible data-use guidance, reconnect/error states, and permission to rebroadcast. Never invent stream URLs. |
| 32 | Digital tasbih counter | Design only | Local-only counter by default, with accessible increment/reset controls and optional haptic feedback only after user gesture/support detection. Do not represent counts as worship validity or upload them by default. |

## Administration and funds

| # | Feature | Current status | Safe implementation gate |
|---:|---|---|---|
| 33 | Volunteer / clean-up coordination | Design only | Admin-approved opportunities with role-based contact access, closing dates, safeguarding rules, and no public exposure of private rota details. |
| 34 | UK Gift Aid declaration and calculator | Design only | Use a payment/Gift Aid provider or charity-approved form and legally reviewed declaration wording. Eligibility, charity identity, donation records, consent, audit, and correction/cancellation flow must be explicit. Never infer eligibility or submit a declaration automatically. |
| 35 | Admin audit logging | Partial security groundwork | Append-only audit events for edits to timetable overrides, notices, listings, Hijri offset, stream metadata, donations configuration, and access roles. Record actor, action, record ID, timestamp, reason, and before/after hashes or approved diff; restrict log access and avoid storing unnecessary sensitive content. |

## Suggested shared data model (design only)

These are logical entities, not applied migrations. Use UUID primary keys, UTC timestamps, explicit `created_by`/`updated_by`, and RLS on every user- or child-linked table. Public content should be published from reviewed records, never directly from model output.

- `official_sources`: source name, canonical URL, allowed host, owner, review state, last verified time, next review time.
- `prayer_timetable_revisions`: date, prayer key, jama'at time, source ID, source revision, fetched/published time, valid-until, approved-by. Keep immutable revisions; only publish a complete, validated set.
- `site_settings_history`: setting key, old/new value, effective-from, reason, editor, approver, created-at. Restrict keys such as Hijri offset to server-validated ranges.
- `public_notices`: category, title/body, status (`draft`, `pending_review`, `published`, `expired`, `cancelled`), source, publisher, reviewer, published-at, expires-at, correction-of ID. Janazah and traffic notices require explicit human publication and short expiry.
- `audit_events`: actor ID/role, action, entity type/ID, timestamp, request/correlation ID, reason, change summary. Append-only policy; never log secrets or full private question text.
- `imam_submissions`: encrypted/private question body, optional contact method, consent version, anonymous mode, status, assigned scholar, response, retention deadline, created-at. Apply strict RLS and retention/deletion controls; separate operational metadata from question content.
- `madrasah_progress`: child ID, guardian ID, class/staff ID, dated progress item, reviewer, correction history. Private by default; no cross-family access.
- `directory_entries`: business/service name, service category, postcode coverage, public contact, evidence/source, verification state, reviewer, reviewed-at, expires-at.
- `community_opportunities`: role/task, location details, safeguarding/access notes, capacity, start/end, publisher, status, contact route. Hide sensitive rota details from public feeds.
- `notification_subscriptions`: user/device token, topic preferences, consent timestamp, revoked-at, last-used-at. Tokens are private; each message references a published notice and expiry.
- `donation_funds` / `donation_transactions` / `gift_aid_declarations`: trustee-approved fund IDs, provider transaction references, status/refund state, declaration text version and explicit donor confirmation. Do not store card details; use provider-hosted checkout and reconcile against provider webhooks.
- `user_preferences`: locale, simplified-learning mode, text scale, contrast mode, haptics. Store only what is needed and allow reset.

## Data-flow and safety rules

1. A timetable fetch is untrusted until validated against the approved source, parsed, timestamped, reviewed when required, and atomically published. Offline clients show the revision date and stale state.
2. AI may classify an intent or draft a response, but cannot publish a timetable, Janazah notice, weather hazard, fundraiser, donation destination, or scholar answer.
3. Complex fatawa can offer the Imam queue only after the mosque approves the recipient workflow and retention policy. A user must see what will be sent and explicitly submit it.
4. Child progress, Imam submissions, donation declarations, push tokens, and admin audit records are private tables with least-privilege policies. Public feed APIs must use separate safe projections.
5. Audit records should prove who changed a public fact without becoming a second store of sensitive content. Log metadata and minimal diffs, not full chat transcripts.
6. Never claim live traffic/weather, zero storage, Gift Aid eligibility, verified halal status, secure anonymity, or app-store compliance until the relevant provider, legal, security, and operational checks pass.

## Release order

1. Honorific display helper and accessibility preferences (low external dependency).
2. Approved source registry + auditable timetable/admin override model.
3. Human-reviewed public notice pipeline and official directory.
4. Imam queue privacy/security design and qualified scholar workflow.
5. Child portal and any notification, weather, audio, donation, or location features only after separate safeguarding/legal/provider review.
