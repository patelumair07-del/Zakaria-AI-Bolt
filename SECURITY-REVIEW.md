# Security review — current local prototype

## Improvements present in this copy

- Incoming JSON is byte-limited while the request stream is read, before JSON parsing.
- Rate limiting fails closed when the service-role client or database RPC is unavailable or returns an unexpected result.
- Missing/blank client identifiers produce a temporary error instead of sharing one `unknown` rate-limit bucket.
- The updated Edge Function converts the in-memory client identifier to a keyed HMAC using the server-only Supabase service-role key before storing it in the rate-limit table. A new unapplied migration rejects non-HMAC identifiers, deletes legacy raw-address rows, indexes window times, and removes expired rate-limit state on requests.
- Chat request generations prevent a cleared conversation from receiving an older response; retries avoid duplicating the user message in provider history.
- Provider secrets are expected in Supabase Edge Function secrets, not in frontend environment variables.
- The account panel now exposes an accessible prototype privacy disclosure describing AI/source processing, explicit saved-chat storage, browser session-token exposure, and unverified deletion/rate-limit retention. It is not a legal privacy policy or approval to collect real data.

## Launch blockers / checks still required

1. **Trusted IP headers are unverified.** The edge function derives a transient rate-limit identity from `x-forwarded-for` or `x-real-ip`. HMAC hashing reduces the risk of storing plain IPs, but does not prevent a caller from spoofing a header if the platform does not overwrite/secure it. Verify behavior in the actual Supabase deployment before public launch. Deploy the updated Edge Function first, then apply `20261024170000_privacy_harden_rate_limit_identifiers.sql`; applying the migration first makes the old Edge Function fail closed until the new code is active.
2. **The endpoint is intentionally public.** `verify_jwt = false` and wildcard CORS are compatible with an unauthenticated prototype but do not authenticate users or prevent non-browser abuse. Rate limiting is not a substitute for authentication or platform abuse controls.
3. **Fail-closed behavior depends on infrastructure.** The database migrations, `increment_rate_limit` RPC, service-role secret, and correct permissions must be deployed and tested in a non-production Supabase project. Apply the HMAC identifier migration only after deploying the matching Edge Function. Otherwise chat will return HTTP 503 by design.
4. **Prompt rules are not a fact-checking system.** The Islamic safety instructions and citation scanner reduce some risks but cannot guarantee every generated claim is correct. A narrow server-only hadith exact-reference lookup is implemented but has not been live-key-tested or reviewed by a qualified scholar. Zakaria-specific records are source-linked, but an authorised mosque representative has not approved them.
5. **Full verification has not passed.** Dependencies did not install successfully in this environment. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` in a network-enabled development environment before deployment.

## Scope

This is a source-level review of the local archive only. No live project, database, API key, provider account, or deployment was accessed or changed.


### Rate-limit RPC parameter validation (24 October 2026)

The current unapplied rate-limit migration rejects a null or non-HMAC identifier and rejects invalid time-window starts: null, negative, not aligned to a 60-second boundary, or more than 60 seconds ahead of database time. This reduces accidental or malformed RPC state, but the RPC still must be tested against PostgreSQL in a disposable non-production project. The incoming identifier is only reliable if the hosting gateway overwrites or otherwise secures the forwarding header used by the function; HMAC hides the value at rest but does not prevent source-IP spoofing at the edge.
