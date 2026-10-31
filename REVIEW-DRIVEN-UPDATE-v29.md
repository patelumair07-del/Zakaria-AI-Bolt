# Review-driven update v29

This release responds to the review of v28 by improving the standalone website preview and documenting how to independently inspect the code and preview together.

## Verification status
- JavaScript syntax check: passed with `node --check` on the extracted embedded script.
- Static presence checks: to be recorded in the accompanying release verification output.
- ZIP integrity: to be checked after packaging.
- Full browser regression: not yet confirmed; previous browser automation was unreliable in this environment.
- npm install / full typecheck / Vitest / production build: not confirmed for this release because registry access has previously failed.

Do not describe the app as fully tested. This patch is a demo/UI enhancement, not a release approval.
