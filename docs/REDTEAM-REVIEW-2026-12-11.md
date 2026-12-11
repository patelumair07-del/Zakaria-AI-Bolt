# Zakaria AI red-team source review — 11 December 2026

**Target:** `integration/launch-candidate-20261209`  
**Review type:** read-only source inspection and GitHub CI metadata review  
**Status:** preliminary; not a penetration test, runtime test, deployment audit, or security certification.

## Executive result

No confirmed exploitable source-level vulnerability was established in this pass. Several controls are implemented defensively, but the public no-auth chat design has deployment-critical assumptions that cannot be verified from repository source alone. Keep the application private and do not enable paid live chat until those assumptions are proven in an isolated staging project.

## Positive controls observed

- Chat requests are bounded by message/history limits and a streaming request-body byte limit.
- Rate limiting is database-backed and fails closed when a client identity or quota check is unavailable.
- Client IP headers are only trusted behind an explicit opt-in setting. The source rejects comma-separated forwarding chains and documents the requirement for a gateway that overwrites the header.
- Client identifiers are HMAC-pseudonymised before persistence; the raw IP and HMAC key are not intended to be logged or returned.
- Browser origins are checked against a strict HTTPS allowlist. The code explicitly documents that CORS is not authentication.
- Provider credentials are read server-side. The code does not put the provider key in the browser bundle.
- The optional safeguarding classifier sends only one candidate message, not conversation history, and accepts only a category label that maps to a locally authored response.
- Explicit Qur'an verse retrieval uses a fixed upstream endpoint, rejects redirects, bounds response size, validates the returned reference and edition, and fails closed when retrieval fails.

## Deployment-critical risks and required evidence

### R1 — Public unauthenticated chat endpoint

The chat Edge Function has `verify_jwt = false`. This is intentional for the current no-login product, but it means the function is publicly reachable. CORS does not stop scripts, command-line clients, or other direct callers.

**Required before paid staging:** verify gateway-level abuse controls, a hard provider budget, database quota enforcement, alerting, and the real client-IP header contract. Do not rely on the browser origin allowlist as an access-control boundary.

### R2 — Trusted proxy header configuration

Rate limiting returns HTTP 503 unless it can derive a valid client identifier. The source only trusts forwarding headers when `ZAKARIA_TRUST_PROXY_IP_HEADERS=true`; the code itself cannot prove that the deployed Supabase gateway overwrites those headers.

**Required before enabling chat:** confirm the exact headers emitted by the deployed gateway using controlled staging requests. Test absent, blank, malformed, comma-separated, spoofed, IPv4, and IPv6 values. Keep the setting disabled until that evidence exists; the fail-closed behaviour is safer than trusting unverified headers.

### R3 — Staging/production isolation

The frontend's public Supabase URL and anon key are browser-visible by design. They are not secrets. The service-role key and provider key must remain in Supabase Edge Function secrets.

**Required before preview:** use a separate staging Supabase project and separate bounded provider credential. Verify the preview origin allowlist and database policies against that staging project. Never copy production service-role/provider credentials into Netlify or any `VITE_*` variable.

### R4 — Safeguarding classifier data transfer

When enabled, the optional secondary classifier sends the candidate message to the configured Groq endpoint. It does not send conversation history and its output is reduced to a fixed local category response.

**Required before enabling:** document the data processor and retention terms, confirm user-facing disclosure and lawful basis/consent expectations for the intended service, and test timeout/unavailable/malformed classifier responses. Keep disabled until reviewed.

### R5 — No executable CI evidence

The latest observed launch-candidate Actions run (#48778380235) failed all four technical jobs with `runner_id: 0`, blank runner names, and empty step arrays. The staging/preview jobs were skipped. The CircleCI status for the same commit also reported failure.

**Interpretation:** this is consistent with runner acquisition/platform failure. It does not establish whether application tests, TypeScript, Vite build, browser checks, PostgreSQL migrations, or RLS tests pass or fail. No technical pass is claimed.

## Release gates

1. Restore a working CI runner and obtain readable logs for every required technical job.
2. Run the full unit, typecheck, production build, distribution, browser and database/RLS suites on the exact candidate commit.
3. Verify gateway IP headers and rate limiting in isolated staging.
4. Verify provider quotas and budget alerts before any live model request.
5. Review Supabase RLS and Edge Function permissions against the staging schema.
6. Verify safeguarding classifier disclosure, data handling and failure behaviour.
7. Complete human product, privacy, safeguarding and religious-content review.
8. Only then consider a private preview. This review does not authorise production deployment.

## Scope limitations

This review inspected the launch-candidate chat Edge Function, client-identifier helper, origin policy, safeguarding classifier, Supabase function config, Netlify config, reconciliation document, and CI metadata. It did not inspect every migration, RLS policy, dependency, frontend route, storage path, or deployed environment. No live endpoint was attacked, no user data was accessed, and no secrets were requested or exposed.
