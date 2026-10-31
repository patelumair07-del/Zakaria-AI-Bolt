# Release notes — v81

**Added:** optional private seven-day Salah log with individual Fajr, Dhuhr, Asr, Maghrib and Isha checkmarks, account-local separation, seven-day London-time history, explicit activation and deletion, and encrypted import/export.

**Hardened:** saved-conversation archive decryption/preview now uses a privacy epoch guard. Tab hiding, page exit, account change, unmount and another decryption request invalidate obsolete async work. The guard is recreated after StrictMode's development-effect replay.

**Tests:** 114 new dependency-free checks across three new suites. The full deterministic offline suite is 93 suites and 10,001,918 checks. 15 additional tests executed independently compiled TypeScript engines in Chromium; not a React UI browser test. Isolated strict TypeScript and syntax/secret scans passed. Full npm/Vite build, database execution and live staging are blocked.

**Privacy caveats:** localStorage remains unencrypted; exported backups are encrypted, but exported files outlive deletion in the browser. Old dates are pruned when the user next opens the tracker. No religious accuracy claims from personal checkmarks.

**Status:** 84.0% estimated implementation / 51.0% estimated production readiness. Not approved for public use.
