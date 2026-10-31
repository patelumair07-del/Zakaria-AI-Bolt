# Zakaria AI v145 — staging gateway compatibility

Read-only verification on 31 October 2026 confirmed that the deployed staging chat function has JWT verification enabled. Modern public API keys are not JWTs and must not be sent as bearer tokens. The ordinary React client currently targets a different function path and sends only the public key. Therefore successful compilation does not prove a working deployed chat.

## Required review before any paid provider canary

- Require a supported authentication method at the selected staging gateway.
- Reject an incompatible public-key-only configuration before making any network request.
- Test that incompatible configuration makes zero requests and cannot incur provider usage.
- Keep any deployed authentication-policy change separate and review rate limiting before making a public endpoint available.
- Never publish API credentials in browser source, logs, or release artifacts.

The existing v144 CI builds are green. This document does not certify live service access, deploy a function, or approve any paid provider request.

Documentation: https://supabase.com/docs/guides/functions/auth-headers
