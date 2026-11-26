# Zakaria AI

Zakaria AI is a mobile-first digital companion prototype for the Zakaria Masjid community in Dewsbury, West Yorkshire. It is a project concept, not an official Zakaria Masjid service or representative.

## Current implementation

- React 18, TypeScript and Vite application.
- Community-facing interface and chat experience.
- Server-side Supabase Edge Function source for the AI request path. The function requires a verified, non-anonymous Supabase account and applies a database-backed limit of 10 requests per 60-second window per account.
- Explicit allowed-origin checks, bounded request/provider payloads, request timeouts and server-side provider credentials.
- The provider returns a clear `not-configured` response when `ZAKARIA_AI_PROVIDER_KEY` is absent. Live AI must not be described as operational until an authorised isolated environment has been configured and verified.
- Explicit Qur'an verse-reference lookup is implemented through alquran.cloud. A successful text lookup verifies the returned verse/reference, not tafsir, interpretation or every claim made about it.
- Hadith retrieval is not implemented. The assistant must not present hadith wording, references or authenticity grades as verified.
- The knowledge retrieval layer supports eight categories: general Islamic knowledge, Qur'an, hadith, worship, Tabligh, Zakaria Masjid, Rida and community. All eight content modules are intentionally empty until reviewed material is approved.

## Knowledge and religious-safety requirements

A knowledge document is eligible for retrieval only when it has:
- Explicit approval and a named approver.
- A recorded approval timestamp and last-reviewed timestamp.
- A traceable HTTPS source URL (without embedded credentials) or a non-empty documentary reference.
- A verified status and provenance matching its category.

Missing or unverified information must remain unavailable rather than being guessed. General Islamic material must remain distinct from official Zakaria community information. Religious rulings, disputed matters and high-stakes personal questions should be referred to an appropriately qualified scholar.

## Security and release status

The Edge Function source includes custom Supabase Auth token validation, account-based fail-closed rate limiting, explicit-origin checks and server-side provider-key handling. The Supabase gateway setting `verify_jwt = false` is paired with that custom validation in the handler; it does not mean the endpoint accepts anonymous users.

The current application and documentation changes are in draft pull requests. The latest candidate still requires exact-commit test execution, database migration/concurrency verification and isolated staging acceptance. No production deployment, staging deployment, database migration application, provider-secret configuration or official content publication is claimed by this repository checkpoint.

Do not:
- Put provider credentials in frontend code or commit secrets.
- Point a staging endpoint at production as a workaround.
- Disable authentication, origin controls or SSO.
- Add mosque prayer times, events, contacts, programmes or announcements without authorised source material and approval.
- Merge or release a draft solely because code has been committed.

## Local development

Use the lockfile for reproducible installs:

```bash
npm ci
npm run dev
```

Verification commands:

```bash
npm run typecheck
npm test
npm run build
```

The build command includes TypeScript compilation, the Vite production build and bundle/performance audit scripts. A successful local command is evidence only for the exact source and environment on which it was run.

## Technology

- React 18 and React DOM
- TypeScript
- Vite 6.4.6
- React Router
- Vitest
- Supabase Edge Function source for the server-side AI boundary
