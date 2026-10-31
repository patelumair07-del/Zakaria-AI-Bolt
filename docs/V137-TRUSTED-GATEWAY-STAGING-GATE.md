# v137 trusted client IP — mandatory staging gate

**Status 31 October 2026:** Code hardened and mocked; no genuine Supabase gateway request inspected. **Do not enable `ZAKARIA_TRUST_PROXY_IP_HEADERS=true` in public without operator proof.**

## The issue fixed

Before v137, both the Edge helper and its older frontend test mirror chose the first comma-separated `X-Forwarded-For` address. When a proxy appends rather than overwrites, that entry can be caller supplied, creating distinct false database rate-limit buckets. v137 rejects **any non-singleton** `X-Forwarded-For` chain; when a chain is present it deliberately will not fall back to `X-Real-IP`. This is a fail-closed change, **not** proof that a singleton address is authentic.

## Required disposable staging protocol

1. Use an isolated, operator-owned test project, **not production**. Apply and independently verify the rate-limit SQL migration and ensure the Edge Function has the correct trusted-origin and service-role settings. Never commit real secrets or print user message contents/IPs in CI logs.
2. With the IP trust flag **disabled**, a valid allowed-origin test request must receive `503` for missing client identity, before model spend. This must not be "fixed" by falling back to a shared anonymous rate-limit bucket.
3. At the gateway level, establish whether caller-supplied `X-Forwarded-For`, `X-Real-IP` and, if available, `CF-Connecting-IP` can be injected, preserved, or overwritten. Prefer gateway/provider documentation plus inspection of synthetic, opt-in requests. Do not assume mere presence, valid IP syntax, or `X-Forwarded-For` position proves trust.
4. Ensure only an **authenticated, gateway-overwritten single IP** reaches the active extractor; an appended two-element chain must be rejected with `503`. Do not enable the flag on a gateway that appends chains or forwards arbitrary caller headers. If singleton overwriting cannot be demonstrated, keep the flag off and design a different verified identity mechanism (e.g., authenticated-user limits plus approved abuse protection) before launch.
5. With a trusted single IP and explicitly enabled flag **only in disposable staging**, verify 10 allowed attempts per database window and the eleventh blocked; prove parallel Edge instances use the same rate-limit database counter, failures return `503`, and raw IPs never enter persistent rows.
6. Repeat legitimate IPv4 and IPv6 cases, invalid or missing headers, malformed/synthetic spoof attempts, the zero-provider-spend rejection path, and CORS. Keep the original religious/topic/privacy checks intact.
7. Obtain a privacy/security reviewer sign-off for the gateway configuration and data-retention limits; independently verify supplied mosque facts and Islamic content. Only then consider a private end-to-end service test. A green source test or GitHub Actions build cannot substitute for these steps.

## Build and test

Use `npm run smoke:v137-forwarding-chain`, `npm run smoke:v133-stack`, and `npm run verify:offline` locally. Real locked `npm ci`, Vitest, `npm run typecheck`, `npm run build`, compiled Chromium browser smoke, disposable PostgreSQL/RLS and Groq-backed HTTPS staging must still run on an approved network-enabled environment. GitHub workflow `.github/workflows/zakaria-real-react-build.yml` performs the compilation checks without needing live service secrets. A successful GitHub Actions run would verify the build, not the real gateway or provider.
