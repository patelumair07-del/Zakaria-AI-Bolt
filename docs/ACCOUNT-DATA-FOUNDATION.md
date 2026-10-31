# Zakaria AI account-data foundation

**Status: signup/sign-in/profile editing plus explicit save/load/delete for individual conversations are implemented in source; schema drafted but not deployed. End-to-end auth/RLS remains unverified.**

The migration `supabase/migrations/20261022180000_add_private_user_profiles_and_saved_chats.sql` establishes a minimal schema for a future account feature.

## Data minimisation

- `display_name` and the product-defined `age_category` are the profile fields beyond the account identity managed by Supabase Auth.
- Sign-up uses age transiently to derive one of six bands (kids 5–12, teens 13–17, youth 18–24, adults 25–44, middle-aged 45–64, elderly 65+); the exact age/date of birth is not saved in the profile. Supabase Auth user metadata also carries the category to support email-confirmation signup.
- Gender, date of birth, home address, school, and other demographic details are not collected. The age-category migration is unapplied and requires review. The category is used for educational presentation, not consequential decisions or changing religious evidence.
- Saved conversation history can contain personal information. The UI explains that saving is explicit, allows deletion of individual conversations, and provides a typed-confirmation account-deletion action.

## Access controls

Both tables have Row Level Security enabled. Policies require `auth.uid() = user_id` for reading, inserting, updating and deleting. Anonymous table access is revoked; authenticated table access is granted subject to RLS. Deleting an auth user cascades to the profile and saved conversations.

## Not complete yet

- This SQL has **not** been applied to Supabase.
- The frontend includes sign-up, sign-in, sign-out and display-name profile editing using Supabase Auth/PostgREST. Signed-in users can explicitly save, list, load and delete their own conversations. The UI lists up to 20 conversations, and each record contains at most 100 messages. Saved response data and Qur’an source URLs are validated before loading. Password-reset email/recovery and a server-side account-deletion Edge Function with typed-confirmation UI are now included in source, but neither has been tested against a configured Supabase project. The deletion function requires `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in the server environment; it verifies the bearer token and deletes only the authenticated user. Password-reset email delivery requires the current app origin to be allowlisted in Supabase Auth redirect settings.
- The account API has 23 authored mocked test cases, but they have not run because Vitest dependencies could not be installed. Saved-conversation API tests are also authored but unrun. No end-to-end account flow or RLS test has been run.
- Do not collect real profile data until the privacy notice, age policy, account deletion flow and database policies have been reviewed. The browser stores the Supabase session tokens in localStorage; malformed stored sessions are rejected and cleared, but assess the XSS/session-storage trade-off before production use.
- Under-13 signup currently includes a parent/guardian permission checkbox, but this is self-attestation only and does not verify consent or age. Do not enable children’s accounts publicly until a separately reviewed UK child-safety, privacy, consent and safeguarding approach is implemented. The age category is not age assurance.

## Before deployment

1. Review the schema and retention requirements with the project owner.
2. Apply only to a dedicated non-production Supabase project.
3. Test cross-user isolation for every operation, including attempts to spoof `user_id`.
4. Implement auth with Supabase Auth; never build password storage manually.
5. Deploy and test the account-deletion Edge Function only after reviewing its service-role permissions and verifying JWT enforcement; test the database cascade. Test saved-chat create/list/load/delete against the RLS policies.
6. Review the applicable privacy notice, consent and age requirements before enabling accounts or adding any new personal-data fields.

### Follow-up validation (22 October 2026)
The account API test file now contains 17 authored mocked cases, including validation that rejects blank or overlong display names before a sign-up request is sent. The source was syntax-transpiled, but the Vitest tests remain unexecuted because dependency installation did not complete. This is not evidence of a successful end-to-end Supabase authentication or RLS test.


### Saved-conversation UI follow-up (23 October 2026)
The account panel offers explicit save-current-chat, load and delete actions for signed-in users. It also includes password-reset email/recovery UI and a typed-confirmation account-deletion flow in source. It also includes a typed-confirmation account-deletion UI backed by a server-side function that verifies the caller and never accepts a user ID from the request body. Saving stores only completed user/assistant messages and caps each record at 100 messages; the UI caps visible saved records at 20. The API validates server-returned message structure and allowlists Qur’an source links. The included Vitest tests are authored but could not be run because npm dependencies are unavailable. The migration remains unapplied, so this feature is not operational until a project owner reviews/applies the migration and verifies auth/RLS in a non-production Supabase project.


## In-app privacy disclosure — 24 October 2026

- Added an accessible `<details>` privacy section to the account panel and linked it from the chat privacy note. It describes what is sent to the configured AI provider, the reference-only Qur’an/hadith retrieval calls, the optional saved-chat behaviour, localStorage session-token exposure, and the prototype's unverified deletion/rate-limit retention state.
- Corrected stale account-panel wording that incorrectly said password reset was not implemented; the source includes reset request/recovery flows, but live Supabase behavior is not tested.
- This is a prototype disclosure and does **not** replace an operator-approved privacy policy, legal review, or a real deployment/data-flow audit.


## Age-category and daily Deen continuation — 24 October 2026

- Added the profile `age_category` field through `20261024190000_add_age_category_to_profiles.sql`; exact age is not persisted. The migration has not been applied to any database.
- Added six age bands and signup validation, plus a guardian-permission acknowledgement for under-13 signups. This checkbox is not verified parental consent; public child access remains blocked on policy/legal review.
- Added a Qur’an verse and hadith of the day section with paraphrased meaning, explanation, direct source links, and one practical reflection per age category. The entries rotate by local calendar day. They are educational summaries and require qualified review before release.
- Passed 18 dependency-free age/daily-Deen assertions. Full Vitest, typecheck/build, Supabase migration execution and browser flows remain unverified.
