# Zakaria AI v134 — Real npm/React build unblock guide

## Scope and status (31 October 2026)

This is a network-independent source project until the exact `npm ci`, Vitest, TypeScript, Vite and real Chromium gates pass on a trusted, network-enabled machine. **Do not call the offline static page a connected chatbot.** No live Groq call, Supabase Auth/database migration or deployed React staging service has been verified.

**Current local evidence**: Node 22.16.0 and Chromium are installed; all 137 tarball URLs in the canonical npm lockfile are from `registry.npmjs.org` and include SHA-512 integrity pins. Npm cache is empty. System DNS cannot resolve the npm registry, Yarn registry, jsDelivr or GitHub raw; no supported outbound proxy is configured. `npm ci --offline` exits `ENOTCACHED` on `yallist@3.1.1` (the first unavailable item, not proof that this is the only missing package). npm registry ping exits `EAI_AGAIN`. These are **network prerequisites**, not a failed React test.

### Route A: GitHub-hosted runner (recommended)

1. Create/use a **private** GitHub repository. Extract the canonical `Zakaria-AI-v134-COMPLETE-SOURCE.zip` and commit the contents *inside* its single top-level folder, not the ZIP itself and not historical v128 forks. Never push `.env`, real JWTs, service-role keys or Groq secrets.
2. Push to `main`. This triggers `.github/workflows/zakaria-real-react-build.yml` on source changes. Or open GitHub → Actions → **Zakaria AI - Real React dependency and build proof** → **Run workflow**.
3. The separate Node 22 and Node 24 jobs use the official npm registry and `npm ci`, verify the lockfile remains unchanged, then run real Vitest, semantic TypeScript, Vite production compilation, distribution auditing and Chromium on all seven pages. Both paths are independent; one failing does not make the other green.
4. A passing job uploads `zakaria-v134-react-node-22` or `zakaria-v134-react-node-24`. Check its `dist/index.html`, `dist/build-info.json`, assets and `artifacts/v134-real-react-build-proof.json`. The build marker must show the tested 40-character Git commit SHA.
5. If installation fails, inspect the first red `npm ci` step: `EAI_AGAIN/ENOTFOUND` = DNS, `ECONNRESET` = transport, `EINTEGRITY` = package/cache corruption, `EUSAGE` = lockfile/package manifest mismatch. Do **not** change the lockfile or substitute fake tarballs to make a red run green.
6. Even a fully green React build does not mean that Supabase/Groq works. Run the existing disposable PostgreSQL CI job, then use a separately approved private HTTPS staging environment with server-only Groq credentials and appropriate secrets. Never paste credentials in chat, upload them in ZIPs or expose them via `VITE_*`.

**No GitHub owner/repository URL or GitHub connection has been supplied.** This release prepares the workflow but cannot create, push to or execute a remote repository without the owner's explicit connection/authorization.

### Route B: Trusted network-enabled developer workstation

```bash
node --version  # Node 22.12+, 24.x or 26+
node scripts/check-v134-lock-provenance.mjs
npm ci --no-audit --no-fund --fetch-retries=2 --fetch-timeout=30000
npm run smoke:v133-stack
npm test -- --reporter=dot
npm run typecheck
npm run build
npm run verify:dist
npm run smoke:browser
```

The `npm run setup:deps` wrapper now tries a complete local npm cache first and, if DNS or an allowed proxy is available, makes a bounded **real npm ci** request. Unlike previous releases, it does **not** require `npm ping` to succeed before trying packages; registry ping endpoints may be blocked separately from the registry. It preserves `package-lock.json`. If both DNS and proxy are absent, it reports a truthful early block instead of hanging.

### Route C: Complete trusted npm cache transfer

If a matching trusted runner previously installed this **exact** lockfile, its full npm cache can sometimes be copied to the blocked machine and used with `npm ci --offline`. Merely copying `yallist` is not sufficient; all required tarballs/platform variants must be present. Never use a downloaded unverified bundle, a modified `integrity` hash, `npm install --force`, or blindly copy another project's `node_modules`.

### Proven local tests

- Full dependency-free regression: **299/299** suites, **105,006,644/105,006,644** reported assertions (mostly repeated/synthetic cases, NOT 105m independent human/security reviews).
- v134 dependency-install/CI tests: **18/18**.
- React→Edge→simulated Supabase RPC→simulated Groq: **11/11**, no live external services.
- TypeScript syntax-only: **158** files; secret-pattern scan passed; release configuration **18/18**.
- Actual npm installation in this workspace: **BLOCKED** (DNS/cache). Real Vitest, semantic typecheck, React build, compiled app browser, live Supabase and live Groq: **NOT VERIFIED**.

### Project progress (planning estimates, not certification)

- IP: **99.2%**, historical design/implementation planning estimate retained without inventing an increase.
- PLR: **55.5%**, unchanged without real build/staging evidence.

**Priority after CI passes:** production React bundle → disposable Supabase migrations/RLS/auth → synthetic private Groq canary → independent Islamic/safeguarding/source review → hosting and privacy/retention approvals.
