# RC74 — Remote build verified

## Exact deployment
- Vercel project: `zakaria-ai-remote-build` (Node 22.x)
- Deployment: `dpl_B9bAvhmFg8CWQmW5WuU4McDtP6QH`
- URL: `https://zakaria-ai-remote-build-i2m00m9ek-chat-7df1.vercel.app`
- State: READY; target is preview; no deployment alias
- Vercel Authentication: SSO protection enabled for all deployments
- Source provenance: application code, tests, package/build configuration and public assets correspond to RC73. The remote snapshot was assembled from the RC70 full-source baseline plus the RC71/RC72/RC73 test-file overrides. Documentation-only additions after RC70 and the unrelated nested `react-transition/` helper subproject were excluded. Vercel commit metadata points to RC73 for traceability; the uploaded archive is not a byte-for-byte export of the entire RC73 Git tree.

## Verification
- `npm test`: 64 Vitest files, 1,851 tests passed; 78 Node tests passed, zero failures
- `tsc -b`: passed
- Vite 6.4.4 production build: passed; 155 modules transformed
- 10 focused bundle-security/performance tests: passed again after build
- Generated-bundle audit: passed, 23 files scanned
- Initial JavaScript graph: 270,995 raw bytes, below the 500,000-byte budget
- 14 deferred chunks verified by manifest

## Performance comparison
RC68 produced one 550.84 KB JS chunk (167.39 KB gzip). RC69/RC74 emits a 271.00 KB entry chunk (86.47 KB gzip), a 50.8% raw reduction to the entry chunk, plus separate route/dependency chunks and a 5.17 KB Vite manifest. This is not a 50.8% reduction in total app code; lazy route chunks load when requested, and some home-page lazy modules load immediately after the entry.

## Limitations
React Router `useLayoutEffect` SSR warnings remain in the server-rendered test harness; tests nevertheless pass. No authenticated interactive browser QA, accessibility review, real AI provider connection or production release was performed. The connected Chromebook Desktop Commander device remained offline (last seen 145 hours earlier), so no local browser could be driven; the Vercel preview is protected by SSO. The preview is SSO-protected and has no alias. Vercel is not connected to GitHub yet; automatic deployment still requires the user's GitHub Login Connection. Do not promote to production without explicit approval.
