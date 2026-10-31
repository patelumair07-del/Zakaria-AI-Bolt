# Zakaria AI v149 — simpler, more useful website

## Why

The React website had an impressive but confusing first experience: seven equal-weight header links; a tall decorative homepage hero; all 24 tools and six groups displayed immediately; and a long list of secondary guides on each main page. The new layout favours a visitor's next useful action, not a feature catalogue.

## React website changes

- **Simple homepage:** a concise, literal description of Zakaria AI; an obvious **Ask Zakaria AI** button and a beginner route. Clear, honest mention that the chatbot may be unavailable during testing.
- **Three starting choices:** **Ask about Islam**, **Explore & learn**, **Reflect today**. Each is a real route and requires no account or stored chat history.
- **Advanced tool directory collapsed by default** behind **See all tools** on Home; accessible and complete when expanded. The Explore page still has the full feature directory.
- **Cleaner desktop header:** Home, Ask Zakaria AI, Daily reflection and Explore, with the other main pages and My Account under a native keyboard-accessible **More** dropdown. The full seven-main-page registry and 24 feature destinations remain intact; no route deleted or renamed.
- **Mobile navigation:** the seven main pages remain accessible after opening **Pages**; the six deep-tool groups sit behind a separate **All tools and resources** disclosure.
- **Shorter, functional page headings:** old ~560px decorative masthead becomes a compact introduction, and the oversized decorative arch is hidden in the React UI.
- **Learning depth is progressive:** on seven main pages, long supporting cards, FAQs and related pages are available behind **More guides and next steps**. They are not removed or persisted.
- **Visual consistency and accessibility:** restrained forest/cream palette, consistent task cards, readable text and spacing, keyboard focus states, real button semantics, responsive single-column layout at mobile widths, reduced-motion and pre-existing reading theme support.

## Verification and limits

- `scripts/smoke-v149-simpler-website.mjs`: 32 source/DOM regressions, including a simulated compact Home DOM; added to `npm run verify:offline` and CI.
- The **real Chromium compiled React browser** check now also asserts v149 home labels and the initially collapsed tool directory, alongside all seven main routes. This is a real rendered-DOM check, but not a full visual expert review or every touch/keyboard interaction.
- v149 is a **draft proposal**, not a deployed/merged site. GitHub CI should be consulted for verified pass/failure; the PR itself is not a test certificate.
- No changes to Groq, the Supabase backend, account permissions, source accuracy or mosque endorsements.
- **Separate static offline/installed demo editions are unchanged**. Do not claim their UX matches this new React redesign without a separate synchronised/static release review and fingerprint update.
- Existing Deen-only, privacy, source-grounding, scholar referral and independent/non-endorsement policies stay unchanged.

## Manual review after passing CI

1. Open compiled React Home at mobile 360px and desktop 1366px; check no horizontal overflow or inaccessible controls.
2. Use Home, main CTA, More, Pages and All tools using both keyboard and touch.
3. Verify that a deeply linked seven-page route loads directly and its collapsed extra guides can open.
4. Test both reading themes and English/Urdu language toggle at mobile widths.
5. Check screen-reader labels and optional account session continuity.
6. Follow the existing backend/launch readiness process before any private beta or public domain.

**All work is isolated to v149; no paid model test or site deployment is authorized by these changes.**
