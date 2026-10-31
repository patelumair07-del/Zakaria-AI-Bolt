# Zakaria AI v37 — answer concern reporting

## Immediate feature added
- Added a user-controlled **Report a concern** panel to each normal assistant answer.
- Categories cover potentially inaccurate/unsupported answers, Qur'an or hadith references needing checks, possible personal fatwas/sensitive rulings, safeguarding/harmful advice, unverified Zakaria Masjid information, and other concerns.
- Optional reviewer note is limited to 1,000 characters; generated answer excerpt is capped at 3,000 characters.
- Report is copied only when the user explicitly chooses **Copy review report**. No endpoint, email address, analytics event, network request, or persistent storage was added.
- Copy text includes a reminder to check the report and remove personal/sensitive information before sharing.
- Added keyboard-focus styles and a live status message for copy success/failure.
- Expanded dependency-free feedback smoke tests from 8 to 16 assertions.

## Verification
- `node --experimental-strip-types scripts/smoke-answer-feedback.mjs`: 16/16 passed.
- `node scripts/verify-offline.mjs`: 916/916 assertions across 39 dependency-free suites passed.
- `node scripts/syntax-scan.mjs`: 87 TypeScript/TSX files transpiled; zero syntax diagnostics. This is not a semantic typecheck.
- `node scripts/scan-handoff-secrets.mjs`: no disallowed `.env` files or recognised high-confidence key/token patterns; heuristic only.
- Full `npm ci`, typecheck, Vitest, production build, browser/screen-reader checks, migrations, and Supabase staging tests remain unverified.

## Important limits
- The standalone HTML preview is a demo artifact and does not run the React app or submit reports. Review the source project separately.
- Report is not sent anywhere automatically. A real review destination should only be added after the owner approves a secure channel and privacy disclosure.
- This is an independent prototype, not an official Zakaria Masjid service.
