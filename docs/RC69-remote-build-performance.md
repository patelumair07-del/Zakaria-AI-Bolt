# RC69 — Remote build recovery and performance work

## Build infrastructure workaround
GitHub Actions jobs on the staging workflow repeatedly ended with runner_id 0 and zero steps. Re-running the failed jobs did not acquire a runner. The connected Desktop Commander device was offline; Replit inspection produced no usable build result. A separate Vercel project `zakaria-ai-remote-build` was created without a Git connection, protected by Vercel Authentication on all deployment targets, with no environment variables or production-domain changes. It is an isolated build lane, not the live Zakaria AI site.

The exact RC68 source commit `363c5d1fb7f6e11004d4e239d3ad6c50fee88efc` was imported through ten SHA-1-verified tar archives. A filename and common-secret-pattern preflight was applied to the 165 production source/configuration files. The successful Vercel deployment `dpl_DgiAifFqZANvxez2c2nZvWBpHGwB` reached READY. It installed 91 packages, passed `npm run typecheck`, passed `npm run build`, transformed 154 modules with Vite 6.4.4 and completed in 19 seconds. The output was 0.91 KB HTML, 48.18 KB CSS, and 550.84 KB JavaScript (167.39 KB gzip). The build warned that a JavaScript chunk exceeded 500 KB. The successful deployment omitted the target field (preview target); Vercel Authentication protection was verified. An earlier request that explicitly passed target=preview resolved incorrectly to production and was canceled immediately; do not repeat that parameter. The project is now configured for Node 22.x (the first successful build ran with the project's prior 26.x default).

The project is not connected to GitHub because Vercel reported that a GitHub Login Connection is required. Automatic deployments will need the user to connect GitHub in Vercel. Until then, the isolated Vercel build is a manual snapshot lane. No secrets or runtime environment variables were uploaded. This is not a full test suite, browser acceptance, or production release.

## Performance change
RC69 replaces static imports of 14 route-specific components with React.lazy dynamic imports and accessible Suspense fallbacks. This includes the RC32 learning/revision/backup pages, RC35 account/prayer tools, RC36 knowledge tools, RC37 learning, RC38 community/all-tools, RC31 fallback, and RC52 community gateway. Lightweight route-name constants remain local to App so they do not eagerly import those page modules. Core landing components remain static. The purpose is to keep unused native route modules out of the initial JS graph. Verify the effect on the next Vercel preview before claiming a size reduction.

## Next acceptance gates
1. Build on Vercel using Node 22.x and compare entry/static-import byte size with RC68.
2. Add Vite manifest generation and an initial-JS budget (<=500,000 raw bytes across entry plus static imports; dynamic route chunks excluded).
3. Run bundle secret/symlink audit after build.
4. Run native regression tests and browser acceptance when a runner becomes available.
5. Keep all previews protected; never promote to production without explicit approval.
