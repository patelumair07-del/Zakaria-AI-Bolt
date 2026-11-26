# RC78 — React Router security patch

Production dependency audit identified two moderate advisories in React Router versions through 7.17.0. The patched 7.18.7 version was resolved remotely in Node 22 with `npm install --package-lock-only --ignore-scripts --save-exact react-router-dom@7.18.7`. The generated lockfile was reconstructed from four bounded Vercel log segments and parsed; both `react-router-dom` and `react-router` resolve to 7.18.7. Package files are committed in RC78 on top of RC77, preserving its GitHub Actions workflow changes.

## Verification

Vercel audit-gated redeployment `dpl_4amnFUVon3SbxS5PmGyaTky1vUHN` completed with READY status. The build explicitly ran:

```sh
npm audit --omit=dev --audit-level=moderate
npm test
npm run build
```

Results:
- Production dependency audit: **0 vulnerabilities**
- Vitest regression suite: **1,851/1,851 passed**
- Node security/infrastructure suite: **78/78 passed**
- TypeScript: passed
- Vite production build: passed
- Bundle credential-pattern audit: passed across 23 files
- Build/performance budget tests: **10/10 passed**
- Initial JavaScript: 293,429 bytes; 14 deferred chunks

The dependency upgrade is verified by automated tests and production compilation. The bundle increased by approximately 22.4 KB versus RC73 but remains within the enforced budget. The preview remains protected by Vercel SSO, has no production target or aliases, and has not undergone authenticated browser/accessibility QA. No production promotion or live AI credentials were added.
