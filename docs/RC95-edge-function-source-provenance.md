# RC95 staging Edge Function source provenance

Audit date: 2026-11-28  
Repository candidate: `47f3efbbc8da687b6013e18bcfce8d580a08a423`  
Supabase staging project: `xuibdmkeuuildziobylk`

This document records source provenance only. It does not authorise deployment.

## `zakaria-timetable-staging`

Deployed metadata:
- Version: 2
- Gateway JWT verification: enabled
- Deployed handler: 6,897 bytes
- Deployed shared live-data module: 24,927 bytes

Both deployed files were compared with the historical `zakaria-v148-staging-scope-readiness` branch and matched byte-for-byte:
- `supabase/functions/zakaria-timetable/index.ts`
- `supabase/functions/_shared/official-live-data.ts`

The current release-candidate branch did not contain these function sources. PR #24 restores them under the staging function name and adds an explicit `verify_jwt = true` entry. It also adds deterministic tests for the response contract, source/date validation, fail-closed behavior, HTTP methods, no-store headers and cache timestamp integrity.

The timetable response deliberately sets mosque approval to `not-confirmed` and Jumu'ah to `null`. It is not an approved timetable.

## `zakaria-ai-chat-staging`

Deployed metadata:
- Version: 2
- Gateway JWT verification: enabled
- Deployed handler: 62,198 bytes
- Deployed file count: 17

Historical source provenance was also recovered from `zakaria-v148-staging-scope-readiness`:
- All 16 deployed shared modules matched byte-for-byte.
- The deployed handler differs from the historical handler by exactly three lines:
  - `classifierEnabled` is hard-set to `false`.
  - `classifierKey` is hard-set to an empty string.
  - `providerKey` is hard-set to an empty string.

Those three deployed substitutions explicitly disable the paid classifier and Groq provider. No provider secrets were read.

The current release candidate contains a newer staging handler and transport implementation. Static review confirmed:
- Main handler: 43,120 bytes; staging handler: 43,261 bytes.
- Replacing the main handler's provider-key line with the two-line hard-off staging gate produces an exact byte-for-byte match with the staging handler.
- Main and staging `transport.ts` files are byte-for-byte identical.
- The staging handler calls `auth.getUser`, rejects `user.is_anonymous`, and uses `hashAccountIdentifier` from the transport module. The transport contains the versioned `account-hmac-v1` identity format.
- The staging provider gate is hard-coded false.

The deployed function is not yet at that newer source version. Its deployment metadata also differs from the current repository configuration, which sets gateway JWT verification off because the newer handler performs explicit token validation itself.

## Release controls

- No Edge Function was deployed during this audit.
- No production resources were changed.
- No provider was enabled and no secrets were accessed.
- The current chat handler must not be deployed until authenticated two-account acceptance is complete.
- The timetable source restoration does not itself approve publishing or using prayer times.
- GitHub Actions run #243 failed before runner allocation because of the account billing restriction. No application test step ran; test status remains unverified.

## Current conclusion

Both deployed staging functions now have identifiable source provenance. The timetable source is restored in PR #24. The deployed chat function is still stale relative to the current candidate, but its provider-off state is confirmed from deployed source. Reconcile and deploy only after live authenticated acceptance and a successful free verification run.
