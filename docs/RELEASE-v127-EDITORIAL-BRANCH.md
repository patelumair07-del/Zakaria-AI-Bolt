# Zakaria AI v127 — Privacy-first Deen tools and launch readiness evidence

**Canonical base:** v126. **Status:** source update verified, **not** an approved public launch.

## Changes
- Fixed an inconsistency: the deeper Deen Practice Tools page previously auto-saved private reflection text in unencrypted `localStorage`, while the primary Daily Reflection editor was temporary. It is now **temporary by default** and stores a readable device copy only after the user checks an explicit opt-in.
- Historical auto-saved reflections are read into the current session and their old storage key is removed when the component mounts, unless storage access is blocked. Users are warned that the session is temporary and manual downloads may contain unencrypted personal content. This is a behaviour change—users should export their work before leaving if they decline persistence.
- Opt-out and clear actions remove the legacy/plaintext browser entry where permitted. Back/forward-cache navigation clears non-persistent text and pending backup preview. Storage failures are handled without a false save-success claim.
- Backup import still requires explicit user confirmation; exported JSON is not encrypted and is not uploaded.
- Added a dependency-free policy module with testable storage semantics and a 44-assertion suite. Updated the previous backup test to follow the delegated input validator instead of matching outdated inline implementation.
- Retained seven full main pages, all source-specific safeguards and canonical unified static/React content. The static HTML preview remains unchanged, because its private text was already temporary.

## Actual checks in this environment
- **289/289 offline suites; 105,006,169/105,006,169 assertions**, many procedurally repeated.
- **44/44 new behavioural/source privacy checks**, existing Deen practice source checks and **28/28 backup checks**.
- New policy module **strict TypeScript checked**, entire source syntax scan **156/156**, secret-pattern and release config scans passed.
- Existing static site local-HTTP + Chromium interaction checks passed. These do not validate the React app.
- **npm ci --offline failed**: missing `yallist@3.1.1`; real React build, full TypeScript/Vitest, Supabase/PostgreSQL/Groq integrations and real hosted PWA offline reload remain unverified.
- No confirmed registration/deployment of `zakaria.ai` and no official mosque endorsement.

## IP / PLR interpretation
Prior subjective estimates: IP 99.0%, PLR 55.5%. v127 repairs an important privacy inconsistency in the real source. A modest **IP 99.1%** estimate is supportable, but **100.0% is not** because the React build and integrated services remain unverified. **PLR 55.5% unchanged**: offline code tests do not establish a +5 percentage-point readiness gain.

## Evidence required for a genuine PLR increase
1. On a network-connected environment run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` on the *exact canonical v127 source* and retain logs/compiled assets.
2. Run the **compiled React** seven-page Chromium smoke with persisted proof of tests and release SHA.
3. Run disposable PostgreSQL migrations/RLS and real Supabase auth, account deletion/recovery and quota tests. Verify interactive reauthentication token properties with two disposable sessions.
4. Deploy a private HTTPS staging build and verify exact file hashes, secure cookies/CORS, service-worker offline reload, provider budget limits and Groq responses.
5. Obtain qualified Islamic-content, safeguarding and privacy/security reviews before any public/community rollout.

Not included in this release: private keys, domain purchase, app-store distribution, live deployment or claims of official mosque approval.
