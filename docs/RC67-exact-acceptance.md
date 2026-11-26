# RC67 — Exact source and preview acceptance safeguards

Two problems addressed: an exported source directory previously relied on manual file verification, and the independent/CI preview accepted any HTTP 200 at port 4173 even if Vite selected a different port. The synthetic preview also wrote logs inside the served output directory.

## Source preflight
On an independently authenticated, trusted Git repository and using a trusted copy of the verifier:
`node scripts/rc67-source-manifest.mjs TRUSTED_REPO FULL_COMMIT NEW_MANIFEST.json`

Record its SHA-256 independently. On the isolated receiver, before installing dependencies or executing candidate code, run a trusted external copy of:
`node /trusted/rc67-source-preflight.mjs RESTORED_SOURCE MANIFEST.json FULL_COMMIT TRUSTED_MANIFEST_SHA256`

The source directory must be a plain export with no .git, node_modules, generated files, or extraneous directories. Verification checks exact candidate metadata, every Git blob ID, byte length, executable flag, and file inventory, refuses unexpected paths and symlinks, and imposes finite size limits. The manifest is only as trustworthy as the independent source and digest pin. Verification is not a sandbox or protection against concurrent modification after verification. Use an isolated private directory with no untrusted writers and no live credentials. Git SHA-1 identifies repository blobs; this is not a signature or production approval. Only regular Git blobs with safe paths are supported.

## Preview preflight
Existing independent acceptance and full acceptance workflow now use strictPort and the direct Vite process PID, and verify exact HTTP index bytes before browser tests. The synthetic build uses a distinct dist subdirectory so its server log is outside the served tree. A local index match and live PID do not establish ownership of the listening socket or verify every asset; use a private clean runner, and continue full browser acceptance and bundle audit. No changes to product code, existing services, hosting configuration or live flags.

## Evidence
Local Node 22.16.0: 8/8 new tests passed. Actual Git hash-object, committed Git tree and independent archive extraction tested; tampering, missing files, extra .env, executable mode, symlinks, bad pin and malformed manifest rejected. Actual loopback HTTP servers tested for exact content, wrong content, redirects, errors, stopped-process guard, oversized and stalled responses. All five new executable/test module blobs matched local Git hashes after upload. Parent RC66 tree had 330 regular blobs with supported paths and modes. Existing wrapper edits are narrow and preserve all browser suites, but no Vite production build, full wrapper execution or GitHub Actions acceptance is claimed for RC67. Prior CI had failed before allocating a runner; local npm registry DNS resolution remained unavailable. No deployment, paid calls, live data or publication. Scores remain 87/73/22.
