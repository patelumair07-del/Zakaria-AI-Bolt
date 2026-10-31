# Zakaria AI v122 — opt-in static PWA draft deployment

## What this does

Creates a **Netlify draft preview** only after the GitHub Actions `static_preview` job passes its actual Chromium service-worker/offline reload checks. The draft contains the **8 reviewed public files** in `installable-website/`. It is not the React chat application and never connects to Supabase or Groq. It is also **not a private preview**: anybody who learns the draft URL may open it. No private account/user data belongs in this edition.

The draft is **not** published on your permanent site, `zakaria.ai`, or any production domain. The workflow contains no `--prod` flag and does not register a domain. The draft URL is written only to a reviewed JSON artifact, `zakaria-static-draft-receipt`, which has a seven-day retention period.

## Setup — account owner action

1. Create a **private** GitHub repository for the canonical v122 source. Review your GitHub Actions permissions and the scripts before enabling Actions.
2. Create a separate Netlify site for static **preview-only** deployment. Do not connect it to `zakaria.ai` yet. Netlify must have no auto-production deployment for this repo/branch.
3. In GitHub, create an environment called `static-preview` with **required reviewer approval**, restricted branches and appropriate deploy protections.
4. Add repository or environment GitHub Actions **secrets** named `NETLIFY_SITE_ID` (Netlify Project ID) and `NETLIFY_AUTH_TOKEN` (a scoped deploy token). **Never paste them into chat, source, env.example or a ZIP.** Use least privilege, rotate as needed.
5. Open GitHub Actions → Zakaria AI CI → Run workflow. Set `publish_static_preview` to **true** only when you intend an unlisted, publicly reachable draft; leave `staging_url` blank.
6. Actions first runs the complete `static_preview` job (actual local HTTP and Chromium offline reload). The draft job then refuses unapproved contexts, secrets/config problems, extra files, symlinks, and fingerprint mismatches.
7. On successful deployment, download the GitHub Actions artifact `zakaria-static-draft-receipt`. Its `previewUrl` is an HTTPS Netlify draft address. Check that it's an independent, static and clearly labelled preview.
8. Validate the remote site with `node scripts/check-v118-deployed-static-site.mjs` using the documented arguments or the existing `verify:hosted-domain` checker. Do not publish production, add DNS, real login or live AI until separate controls are reviewed.

**This session did not execute the GitHub workflow, connect hosting, publish to Netlify, verify domain ownership, or generate a live URL.** Only the local preflight and mocked checks ran.

## Protection boundaries

- The preview publish job is only triggered manually with an explicit opt-in, and it depends on `static_preview` passing.
- `check-v122-static-publish.mjs` independently refuses missing approval, malformed deploy config, unexpected files, symlinks or altered SHA-256 hashes. This is useful local evidence, **not** a replacement for repository review or secret hygiene.
- The CLI receives credentials as environment variables rather than command-line arguments, and the JSON output is stored in runner temporary storage. The receipt script allowlists Netlify draft domains and does not include tokens.
- The workflow uses Netlify CLI version 20 pinned for reproducibility, but this version and the exact output schema must be confirmed by a **successful run** before treating the workflow as deployed.
- Netlify draft URLs are public-to-anyone-with-the-link, not authentication-protected. A private preview would need additional hosting-level access controls.
- The full React app, PostgreSQL RLS, deployed Supabase, Groq integration, scholar/community editorial approval and registered `zakaria.ai` domain remain separate blockers for the production service.
