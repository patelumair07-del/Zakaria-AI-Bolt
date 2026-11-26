# RC70 — Build-time performance and bundle security gates

## Why
The RC68 remote build exposed a 550.84 KB single JavaScript output (167.39 KB gzip). RC69 route-level lazy loading emitted a 271.00 KB entry chunk (86.47 KB gzip) and 17 additional route/dependency chunks. The entry chunk is 50.8% smaller by raw bytes; the actual first-route transfer also includes any lazy modules rendered immediately on that route.

## Release gates
- Vite emits `dist/.vite/manifest.json`.
- Build runs the focused Node test suites for bundle security and performance-budget behavior.
- Bundle audit checks generated output for secret-looking patterns, forbidden files, symlinks, missing index/JS and bounded file sizes.
- Performance audit follows the Vite entry's static import closure, measures raw JS bytes, excludes dynamic imports, verifies dynamic chunk files, requires at least eight deferred chunks, and enforces a 500,000-byte initial-JS ceiling.
- The build fails closed if the manifest, static dependency, dynamic chunk or safe path is missing or malformed.

This is a deterministic bundle guard, not a Lighthouse score, browser test, penetration test or proof that no secret exists. It does not measure CSS, font, image or runtime network cost. Browser acceptance and the full native regression suite remain separate release gates.
