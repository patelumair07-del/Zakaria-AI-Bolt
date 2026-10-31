# Zakaria AI v125 — Account profile response hardening

Canonical source derived from v124. Fixed `getProfile` so malformed Supabase REST payloads (non-arrays, null array entries, wrong display-name types) do not crash the account panel or render arbitrary response values. Valid names are bounded to 80 characters. This is a targeted defensive fix, **not** 100 features or a production launch.

Validation: dependency-free regression 286/286 suites, 105006084/105006084 assertions; syntax scan 154 TS/TSX files; secret heuristic scan pass. Full TypeScript typecheck, production React build, live Supabase/Groq, hosted PWA remain unverified here.
