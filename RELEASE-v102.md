# Zakaria AI v102 — Mobile navigation and updated real-browser release gates

Date: 29 October 2026. Source ZIP for review; **not a public release**.

## Changes shipped in source

- The existing **24 independently routed full pages** remain, retaining the green-and-gold brand.
- Phones and narrow devices (760px and under) now show **Browse pages**, a single collapsible 24-link navigation directory grouped into Start, Qur’an & learning, Worship, Community, My space and About. Standard desktop navigation remains.
- The menu closes when users choose a page, press Escape, tap outside the header, resize to desktop or navigate by Back/Forward. Escape returns focus to the menu button.
- On narrow screens links have 44px minimum touch targets, a bounded scrolling container and a single-column layout below 390px.
- Added a keyboard **Skip to main content** link whose handler preserves `#/tab/...` routing instead of overwriting the hash; added tab-specific document titles and polite page announcements for assistive technology.
- Corrected **obsolete real-browser smoke gates** that expected the pre-v100 one-long-page layout. Real-browser CI now requires **both** the Home feature directory and the separate Chat page to mount. A separate private staging checker also requires the history-sharing opt-in checkbox to be present and OFF by default on the Chat page.
- This is a **UI/navigation and test-gate** release, not a new theological feature or change to account privacy policy.

## Tests performed here (29 October 2026)

- **260/260 dependency-free offline suites** and **105,004,815/105,004,815 assertions** passed across 120 runner processes. Counts include the previously existing synthetic and repetitive property checks; they are not independent religious or security audits.
- **64/64 v102 mobile navigation checks** passed (route mapping, menu state transitions, source and keyboard contracts).
- **12/12** updated browser smoke-gate fixture checks and **19/19** separate staging Home/Chat fixture checks passed. These are mocked DOM scenarios, **not** actual compiled or staged browser results.
- **140 TypeScript/TSX files** passed syntax-only transpilation; isolated strict semantic typecheck passed for the navigation state and registry; **18/18 release configuration checks** and heuristic secret scan passed.
- **Production build blocked:** `npm ci --offline` fails because the `yallist-3.1.1` tarball is uncached. As a result, `npm run build` fails on missing React/framework declarations; `npm run smoke:browser` deliberately reports that no compiled `dist` exists. A previous online installation attempt exceeded its timeout, so successful package download cannot be claimed.
- Actual mobile device/browser interaction, production bundle, live database/RLS, live Groq, Supabase gateway, official Zakaria mosque content, and independent scholarly and safeguarding review remain unverified.

## Progress — planning estimates, not independent certification

- Implementation: **95.6%**, up from v101's 95.2%, reflecting mobile usability and relevant release-gate repairs.
- Production launch readiness: **55.5%, unchanged** — no real production build or live staging evidence was obtained.
- Public release: **NOT READY**.

## Next maintainer steps

1. On a network-enabled machine, run `npm ci`, then `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist` and `npm run smoke:browser`. **The smoke now exercises both Home and Chat.**
2. Test a 375px phone, 390px phone, 768px tablet and desktop for menu toggle, Escape focus restoration, outside click, language switch, Back/Forward, keyboard skip link and scroll.
3. Run the real PostgreSQL migration/RLS tests against a disposable database, including the daily model-budget RPC and account isolation.
4. Deploy privately with the correct HTTPS browser origin allowlist and run the actual staging gate (`npm run verify:staging`), including the Chat opt-in control.
5. Have an authorised reviewer independently verify privacy and safeguarding; have qualified Islamic reviewers check citations, religious advice boundaries and mosque-source provenance. Do not imply official mosque endorsement.

Source is fully editable. No credentials or hosted environment were changed.
