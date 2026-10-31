# Zakaria AI — reviewer guide

Thank you for reviewing this project. Zakaria AI is a **digital companion concept for the Zakaria community in Dewsbury**. It is a prototype, not an official statement or religious authority.

## What feedback is most useful?

Please review these areas:

1. **Purpose and audience:** Is it clear who this is for and what problems it should solve?
2. **User experience:** Is the interface easy to understand on mobile? Are the main pathways and chat entry point obvious?
3. **Trust and religious accuracy:** Does the assistant clearly separate verified local mosque information from general information? Does it avoid pretending to be an Imam or Mufti?
4. **Local information:** Are links to official pages appropriate? Are prayer times, events, classes, contacts, and announcements handled without guessing?
5. **Islamic-only scope:** Does the assistant refuse general worldly requests while allowing questions about Islam, the Deen, Islamic practice and verified Zakaria community information? Are ambiguous cases and follow-ups handled sensibly?
6. **Privacy and safety:** Review the expandable privacy disclosure in the account panel, not just this document. Is any requested profile information genuinely necessary? The current signup/profile flow collects a display name and an age input, then stores one of six derived age categories (not the exact age) in profile/auth metadata; gender is not collected. This is still personal data, and under-13 signup is paused in the client until independently reviewed guardian safeguards exist; the server-side signup restriction is not yet deployed. Review whether collecting and retaining the age category is necessary, and check whether the disclosure accurately reflects session-token storage, provider/reference processing, saved chats, rate-limit data and account deletion. Do not use real children’s accounts until UK child-safety, age-assurance, parental-consent, privacy and safeguarding requirements have been independently reviewed.
7. **Accessibility:** Are the text, contrast, navigation, labels, and error messages understandable?
8. **Missing features:** What should be added, changed, simplified, or removed before a pilot?

## Important limitations

- Do not treat demo responses as live AI answers.
- The Islamic-only scope gate is a conservative keyword/pattern rule, not semantic classification; test edge cases.
- Live prayer/event source parsing and the full production build must be verified in a network-enabled environment.
- Account recovery, saved conversations and account deletion are included in source but need non-production Supabase integration tests; the migrations have not been applied. The saved-conversation trigger enforces message/source metadata shape; the rate-limit migration allows only HMAC-pseudonymous identifiers and deletes legacy raw-address counters.
- The public events page may not expose structured current events; the assistant must not invent event names, times, venues, speakers, or booking status.
- Before database testing, deploy the updated `zakaria-ai-chat` Edge Function first, then apply `20261024160000_harden_saved_conversations.sql` and `20261024170000_privacy_harden_rate_limit_identifiers.sql` in a disposable non-production project. The latter intentionally rejects the older raw-IP identifier format; applying it before the Edge Function update will cause requests to fail closed. Check trusted proxy forwarding headers at the actual deployment edge.
- The project has not been approved or endorsed by Zakaria Masjid unless separate written approval is obtained.

## How to give feedback

Use `REVIEW-FEEDBACK-TEMPLATE.md` or send a list grouped into:

- Must fix before pilot
- Should fix soon
- Nice to have
- Questions needing a decision

For each issue, please include the screen/path, what happened, what you expected, and (if possible) a screenshot. Please do not send passwords, API keys, service-role keys, or other secrets.

## In-app answer-review workflow (v54)

A signed-in user may explicitly submit an answer excerpt and optional suggested correction to the private review queue. Submitted reports contain the answer excerpt, concern category, optional user note, optional proposed replacement, and only a source link that passes the project's canonical Qur'an/hadith URL checks. Users should remove personal or sensitive details. Copying a report does not submit it.

Reviewer access is **not self-service**. A trusted database administrator must provision the reviewer's confirmed Supabase user ID in `public.answer_reviewers`. Reviewers can see the queue and append one of three decision events: approve for editorial follow-up, request changes, or reject. A reviewer cannot decide their own proposal. These decisions are audit records only; none changes the live model, knowledge base, mosque information, or published content.

Before using the queue for real community reports, apply the migration in a disposable project and verify cross-user isolation, reviewer provisioning/revocation, account-deletion cascades, session expiry, and the deployed database policies. This prototype does not itself confer mosque authority or religious expertise. A submitted or approved correction still needs the appropriate authorised local or qualified scholarly review before anybody changes product content outside the queue.
