# What Zakaria AI still needs — prioritised after v26 browser testing

## P0 — before a community trial

1. **Test the actual React/Vite application in a real browser.** The standalone HTML preview is a design/demo artifact, not a replacement for app runtime, auth or backend testing. Run the full app on a network-enabled machine once dependencies install; then test keyboard, mobile, console and network behaviour in CI.
2. **Ship a source/provenance panel for live answers.** Show exactly which source backs a claim, link to it, include the reference and context (especially for Qur’an/hadith), and state when no source was found. Never show a citation-shaped label if lookup did not verify it.
3. **Verify religious answer quality with qualified reviewers.** Source retrieval is not the same as scholarly verification. Use an approved sample question set covering basic learning, disputes of interpretation, missing references, personal rulings and refusal cases.
4. **Verify authorised mosque information.** Local prayer times, Jumu’ah changes, announcements, contacts and events need a documented official source, freshness checks, failure behaviour and explicit approval for display. No implied endorsement.
5. **Complete privacy/security gates.** Configure and test auth, account ownership/RLS, data deletion, rate limits, retention and the privacy notice against a real isolated Supabase project. Never use real community personal data while this is unverified.

## P1 — before opening beyond a small reviewed pilot

6. **Reviewer workflow with editable feedback.** Let a reviewer suggest replacement wording and cite proposed sources; keep submissions as drafts that require approval before they become shared knowledge. Record who approved what and when, without silently applying user-submitted facts.
7. **Accessible response feedback and reporting.** Keep helpful/needs-review controls keyboard accessible, explain whether feedback is local or submitted, and avoid collecting sensitive text without a clear need and notice.
8. **CI browser regression tests.** Reproduce the v26 path search, empty state, scope refusal, no-source response, chat clear/focus, mobile navigation and viewport tests against the actual app.
9. **Data-minimisation and child-safety review.** Confirm whether age collection is essential, avoid collecting gender unless there is a clearly justified, approved use, document retention and consent, and do not treat an age checkbox as verified parental consent.

## P2 — after safety and reliability are proven

10. **Approved content management.** Maintain reviewed source records with dates, owners, change history, expiry/review dates and a rollback mechanism.
11. **Quality feedback loop.** Use reviewed, anonymised failure reports to improve responses; separate content suggestions from verified source records.
12. **Product finish.** Persist theme/progress only if it materially helps users and privacy rules are clear; add a visible no-results recovery suggestion, source freshness labels and clear outage states.

## Explicitly not present in the standalone preview

No live AI, authenticated profiles, persistence, official mosque data, prayer timetable, verified citation retrieval, reviewer back office, or data submission. The page says so and keeps messages local to the browser tab.
