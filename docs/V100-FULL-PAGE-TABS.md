# Zakaria AI v100: dedicated feature tabs

## What changed
The previous homepage stacked nearly every feature vertically. v100 instead shows a homepage directory and one full-screen feature tab at a time. Six horizontally scrollable navigation groups expose **18 independent screens**:

| Group | Dedicated screens |
|---|---|
| Start | Home, AI Chat, Daily Deen |
| Qur’an & learning | Duas, Surah Practice, Learning Pathways, My Learning Goals, Guided Activities, Source Checker |
| Worship | Deen tools, Salah Tracker, Prayer Times |
| Community | Community Updates, Visitor Guide, Ask a Scholar |
| My space | Study Notebook, My Account |
| About | About Zakaria AI |

### How the tabs work
- The header has a **category row** and a second row with that category's **individual full-page tabs**. Both rows scroll horizontally on small screens.
- Home has direct-opening cards for all other features.
- URL fragments are namespaced, e.g. `#/tab/chat`, `#/tab/duas`, `#/tab/salah`. Use Back/Forward to restore the previous page. Legacy `#chat`, `#explore`, `#daily-dua`, and `#salah-tracker` deep links are recognised.
- The active tab is indicated with `aria-selected`. Use Arrow Left/Right, Home and End to move between tabs within the selected category. A tab panel has a labelled accessible region.
- Chat messages, answer mode, the prior-chat-sharing **opt-in** and locally saved study notes remain in App state across navigation. Changing pages does **not** silently turn chat history sharing on. Loading a saved account conversation switches to the AI Chat tab and resets the history-sharing opt-in to off.
- The account panel remains mounted in a hidden panel when not selected, so authentication restoration, signout and session changes remain active. Inactive **other** panels are empty and hidden; they don't invoke unverified live feeds in the background.
- Password recovery tokens remain handled by the account panel and are not included in tab paths.

## Testing and limitations
`npm run smoke:v100-full-tabs` tests the registry, hash mapping, source mount model, browser-history wiring, keyboard accessibility contract and privacy-state ownership **without npm dependencies**. It is also included in `verify:offline` and GitHub CI.

The static/synthetic checks do not constitute a real browser integration test. The full app build (`npm run build`) and a Chromium UI smoke test still need installed React, Vite and other npm packages. A reliable private staging deployment remains unverified. The PR must not be represented as production ready until those gates pass.

No religious references, mosque announcements, prayer times or third-party sources were fabricated by this navigation change. Independent Islamic and safeguarding review remains a release gate.
