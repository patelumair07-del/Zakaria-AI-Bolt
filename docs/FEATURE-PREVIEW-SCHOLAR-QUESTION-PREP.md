# Feature preview: prepare a question for a qualified scholar

## What is included

- A local form to describe an Islamic question and optional general context.
- Character limits on both input fields.
- An editable suggested message with a polite greeting and a request for scholarly explanation.
- A clipboard action with visible success/failure feedback.
- Clear privacy wording: this is a draft helper only and does not submit or save anything.

## What is deliberately not included

- No Imam/Mufti directory or verified contact destination.
- No claim of anonymity, encryption, deletion, or confidential handling by a scholar.
- No backend submission, account storage, analytics event, or queue.
- No automatic claim that the question has been received or answered.

## Why

Personal religious questions can contain sensitive information. Until a real recipient, access controls, retention policy, safeguarding process, and official approval are established, a local-only editable draft is safer than collecting questions in an unverified inbox.

## Manual checks before release

1. Confirm keyboard navigation and screen-reader labels in a browser.
2. Test clipboard success and denial paths on desktop and mobile.
3. Review the privacy text with the project owner.
4. If submission is later approved, design the recipient, authentication/abuse controls, retention, deletion, safeguarding, and privacy notice before connecting a backend.

## Server-side escalation guard — 25 October 2026

The chat Edge Function now intercepts messages that combine personal-case wording with a high-stakes religious topic (for example, a user's own talaq/divorce, inheritance, mortgage/riba, medication while fasting, or a request for a fatwa). It returns a fixed scholar-escalation message before calling the AI provider. General educational questions such as “What is talaq in Islam?” remain eligible for normal cautious educational answers.

This is a conservative keyword rule, not a perfect semantic classifier: wording may be missed or over-triggered. It does not route the question, create a ticket, contact an Imam, or guarantee that a qualified scholar will respond. Keep the ordinary safety response and safeguarding procedures separate from this religious escalation rule.
