# Zakaria AI v143 — the actual path to a connected React build

**Canonical version:** v143. This is an editable Vite/React/Supabase/Groq project, not a deployed AI chatbot.

## What is fixed
- React production service worker now precaches the **compiled entry JS, CSS, and modulepreload chunks on first installation**. Prior versions could cache the HTML but fail to boot React on the first offline reload.
- Precache rejects missing/HTML-fallback/oversized/unsafe compiled files and corrects compressed-response cache metadata. Runtime cache writes are covered by the fetch event lifetime, and query-token assets are not cached.
- A separate manually approved GitHub Actions job can build the actual **Supabase-configured** frontend. The normal build remains a credential-free compile proof.
- Codespaces provides another network-enabled path when local npm DNS fails.

## Exact next actions to get a REAL npm/React build

1. Create a **private GitHub repository** for Zakaria AI.
2. Extract `Zakaria-AI-v143-GITHUB-ROOT.zip` and put **its contents** (including hidden `.github` and `.devcontainer`) **directly at repository root**. The root must contain `package.json`, `package-lock.json`, `src/`, `public/`, `supabase/`, `scripts/`, `.github/`.
3. Push the code. In GitHub → Actions → **Zakaria AI - Real React dependency and build proof** → Run workflow, leave **build_connected_staging** *unchecked*. The Node 22 and Node 24 jobs will attempt the real `npm ci`, Vitest, `tsc`, Vite and Chromium. Download build evidence from Actions.
4. **Alternative:** open the private repo in GitHub Codespaces. Its `.devcontainer` automatically attempts `npm ci`, TypeScript and Vite using Node 22 with network access. If successful, run `npm test -- --reporter=dot` and `npm run smoke:browser` yourself. Never expose dev ports publicly without review.
5. Only after the credential-free build is green, set these GitHub repository configuration entries for a **disposable Supabase staging project**:
   - Repository variable: `ZAKARIA_STAGING_SUPABASE_URL` = `https://YOUR_20_CHARACTER_PROJECT_REF.supabase.co`
   - Repository variable: `ZAKARIA_STAGING_EXPECTED_PROJECT_REF` = the same project ref
   - GitHub secret: `ZAKARIA_STAGING_PUBLIC_KEY` = Supabase publishable/anon **PUBLIC** key only
   - **Never use** Supabase service-role / `sb_secret_` or a Groq key as a browser key.
6. Run the same GitHub Action manually with **build_connected_staging** checked. A separate job verifies the project reference and the actual compiled JS before producing a **connected staging build artifact**. It does **NOT deploy**, contact the Supabase database, or spend Groq credits.
7. Deploy the reviewed artifact to **private HTTPS staging** and run the read-only staging checks. Then, with explicit separate approval and a properly configured trusted gateway/quotas, test one real Groq Deen question using the v139 canary.

## Evidence boundary

Local in this ChatGPT workspace: offline regression + simulated CacheStorage + compiled-fixture checks. Full React 18 typecheck/Vite build, real service-worker installation, hosted GitHub Actions, PostgreSQL, Supabase Auth/RLS and Groq are **not verified here**. npm registry/hosts cannot be reached from the workspace. Static website previews are not live AI chat.

Do not treat 99.2% IP or 55.5% PLR as measured readiness; they are previously agreed planning estimates.
