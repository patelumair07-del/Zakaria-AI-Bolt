# v114 browser and accessibility QA

The seven main navigation pages must be independent full routes: Daily Reflection (`#/tab/daily-deen`), Your Journey (`#/tab/journey`), Ask Zakaria AI (`#/tab/chat`), Explore (`#/tab/explore`), How It Works (`#/tab/how-it-works`), Community (`#/tab/updates`), Start Here (`#/tab/start-here`). All other deep-feature routes remain preserved.

## Tests requiring *no* project npm dependencies

- `npm run verify:offline` verifies the compiled-route contract **using authored HTML fixtures**; it cannot show the real React app.
- `npm run smoke:v114-preview-chromium` really exercises the static non-live preview in Chromium via CDP `Page.setDocumentContent`, not a React production build or actual network page load. This sandbox blocks HTTP navigation to localhost, hence document injection. Tests navigation clicks, selected links, mobile page menu and theme. Chrome/Chromium must be installed.

## Tests requiring successful npm install/build

- `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run verify:dist`, `npm run smoke:browser`.
- The last command must refuse to pass when `dist/` is absent; on a valid real build it checks Home and **all seven compiled routes**.
- Do not substitute the standalone preview for the compiled-app smoke. In CI the complete browser test precedes the preview interaction test.

## Accessibility change

A standalone page with links in `<nav>` should not expose `role="tabpanel"` unless it is controlled by actual ARIA tab elements. v114 changes `role="tabpanel"` to `role="region"` on two named full-page containers without changing the HTML element, deep link or route state. Verify the generated accessibility tree when the full React build is available.

## Publishing boundary

Neither the screenshots nor the injected preview prove the AI backend, registration, account deletion, official mosque data, mobile screen-reader behaviour or successful hosting. The current build lacks locked dependencies in this restricted environment; maintain staging-only status.
