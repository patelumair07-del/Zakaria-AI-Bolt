# RC80–RC84 — Citation scanner hardening

## Defect

The citation scanner previously used a response-wide religious-context flag for bare numeric references. This could misclassify an ordinary clock time such as `3:15 PM` as Qur'an `3:15` when the same answer mentioned Qur'an, Islam, or hadith elsewhere.

## Correction

The client scanner and Supabase edge scanner now use the same local-context and time-expression guards:

- Bare `N:N` references require nearby religious context rather than a keyword anywhere in the response.
- The nearby context recognises Qur'an, Surah, Ayah, Islam/Islamic, Muslim, Hadith, Sahih, Bukhari, Prophet, Allah and Sunnah.
- AM/PM suffixes and event/time phrasing (for example, class/meeting/prayer/lesson scheduled at a time) suppress likely clock times.
- Explicit Surah/Qur'an-prefixed references remain high-confidence.
- A real verse reference elsewhere in the same response is still detected even when a nearby clock time is present.
- The frontend prompt's source-block marker was aligned with the live edge prompt: `RETRIEVED QUR'AN TRANSLATION`.

## Regression and parity tests

Added regression coverage for:
- `3:15 PM` after a Qur'an lesson
- `15:30` in a lesson schedule
- clock times in Islamic-studies context
- bare verse references near Qur'an context
- bare verse references adjacent to hadith context
- preserving a real verse reference elsewhere in an answer containing a clock time

The Node edge-security audit now compares normalized client/edge implementations for Quran patterns, reference validation, local context, time classification and the main Quran-reference finder. It also checks the shared source marker and core safeguards in both prompt copies.

## RC84 verification

Vercel deployment: `dpl_7eNMHuUcFUXs7AXux33L12Xv15fD`

| Gate | Result |
|---|---:|
| Production npm audit | 0 vulnerabilities |
| Vitest | 1,853/1,853 passed |
| Node tests | 81/81 passed |
| TypeScript | Passed |
| Vite production build | Passed |
| Bundle credential audit | Passed; 23 files |
| Build/performance tests | 10/10 passed |
| Initial JavaScript | 293,429 bytes |
| Deferred chunks | 14 |

## Limitations and release status

This scanner detects citation-shaped patterns. It does **not** authenticate a religious source, verify the meaning of a verse, establish hadith grading, or replace scholarly review. It is a safety guardrail, not a religious-verification engine.

The RC84 build is an automated build/test pass only. The preview remains protected by Vercel SSO and has no production alias. Authenticated browser/accessibility QA remains outstanding. The Supabase function has not been deployed and no live AI credentials were added.
