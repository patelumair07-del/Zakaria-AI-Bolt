# Zakaria AI v141 — read-only staging verification across lazy-loaded React chunks
31 October 2026 · Direct successor to canonical v140

## Actual change

v140's deployment check only scanned the single `index-<hash>.js` entrypoint for the expected Supabase project reference and accidental server-token patterns. Vite may split pages into additional lazily loaded JavaScript modules. A stale Supabase origin or a leaked API token in one of those imported modules would not be seen by the old check.

**v141 expands the existing checker** to follow a *bounded, same-origin, hashed Vite JS chunk graph* using quoted import/dependency-map references. The checker fetches chunks without credentials and without following redirects; refuses unsafe paths, missing/misrouted/HTML-fallback chunks, invalid MIME or `nosniff`, ambiguous Supabase origins and patterns consistent with private keys. A cyclic import is fetched once. Limits: **24 files**, **5 MiB per file**, **16 MiB total**, with a request timeout. The private Groq canary still runs only after this read-only check and explicit operator approval.

The checker reads publicly served JavaScript but cannot execute the app or prove that every dynamically computed import is reachable. It is NOT a complete secrets scanner, a cryptographic authentication test, a live API test or a guarantee that a public key matches a backend project. As in v140, the backend URL could appear in unrelated code. Real browser/network inspection remains necessary.

## Files changed

- `scripts/check-v140-deployed-backend-binding.mjs`: inspect reachable same-origin chunks and aggregate project/credential signals; preserve its public CLI and v140 contract.
- `scripts/smoke-v141-deployed-chunk-graph.mjs`: 26 focused scenarios using mocked HTTP, including secret/second project in child chunks, cycles, missing assets, path traversal, response validation, request limits and no credential transmission.
- `.github/workflows/zakaria-ai-ci.yml` and `.github/workflows/zakaria-real-react-build.yml`: integrate the v141 checks before live staging requests.
- `scripts/verify-offline.mjs`, `package.json`, README and this report.

## Verification in this environment

- 26/26 new v141 focused scenarios passed.
- 20/20 retained v140 binding scenarios passed.
- 306/306 dependency-free offline suites passed, 105,006,813 reported assertions (mostly repeated/synthetic numeric cases).
- 158/158 source TypeScript/TSX syntax scan passed (does not establish full semantic correctness).
- 18/18 release-config checks passed.
- Heuristic credential scan passed. Both GitHub Actions YAML files parsed.
- Official npm lockfile provenance passed: 137 integrity-pinned tarball entries; lockfile unchanged.
- `npm ci --offline` still fails with `ENOTCACHED` on `yallist@3.1.1`. Real React compilation/Vitest cannot be verified here.

**No public or private deployment was made.** GitHub repository was not connected, no staging URL/credentials were supplied, and no live Supabase, PostgreSQL, Auth or Groq calls were made. Static website is unchanged from v140 and is not the live AI chatbot.

Historical **IP 99.2% / PLR 55.5%** are subjective planning baselines, unchanged.

## What would actually unblock production testing

1. Upload this complete source (including `.github/workflows`) to a private GitHub repository and run `Zakaria AI - Real React dependency and build proof`. Confirm successful locked `npm ci`, *real* Vitest/TypeScript/Vite and Chromium checks on Node 22/24.
2. Verify the compiled application and its public `VITE_SUPABASE_URL` and anon/publishable key against a disposable project, then deploy behind HTTPS. Never put a service-role secret or Groq token in `VITE_` variables.
3. Check the database migrations, RLS, Auth, verified gateway headers, budgets and allowed origins in real private staging. Run v141 staging-binding read-only check prior to the explicit, paid Deen-only Groq canary.
4. Obtain mosque/source approval and a security review before publicly inviting users.
