# Zakaria AI — preferred domain: `zakaria.ai`

**Status at 30 October 2026:** proposed, **not verified available, registered, or deployed**. An attempted direct registry RDAP query could not be completed from this environment. Do not treat DNS records or a page appearing at this address as proof you own or control it. Always use the registrar's checkout and ownership dashboard.

## Registration and budget
- The `.ai` extension is commonly registered for a minimum two-year term. Cloudflare Registrar publicly lists approximately US$80 per year for `.ai` as of 30 Oct 2026, so the indicative two-year minimum is US$160 before applicable taxes. This is **not a quote or reservation for zakaria.ai**. See https://pricing.registrar.cloudflare.com/ and https://www.nic.ai/faq.
- Search `zakaria.ai` in a registrar's live domain search, verify any premium/reserved status, term, tax, renewal charges and whois data. Register **only from your own account** with registrar 2FA, auto-renew and private contact details. If unavailable, agree an alternate name first.
- This project is an **independent** companion and is not represented as Zakaria Masjid's authorised official property. Confirm permission for any mosque logo/name use before publication.

## Static PWA publish plan
1. Unzip `Zakaria-AI-Website-v120-INSTALLABLE.zip`. Publish the **contents at the site root**, not the whole developer source, to a hosting account you control (e.g. Netlify Drop). Never upload Supabase keys or real personal data.
2. Visit your genuine temporary HTTPS hosting URL to check the seven pages and privacy warnings before attaching the domain. A static preview is public when hosted; noindex is not access control.
3. After registering `zakaria.ai`, add it to hosting **Domain management** and follow the DNS instructions provided for **your project**. Set `https://zakaria.ai/` as primary only after validation. Optionally redirect `www.zakaria.ai` to primary. Do not blindly paste guessed A/CNAME records.
4. Check TLS certificate, DNS records, MIME types, manifest, secure headers, Chrome installation and airplane-mode reload on an actual phone. Avoid installing from a temporary domain if you want the final app identity to use `zakaria.ai`.
5. In the **v120 source root** run `node scripts/check-v120-zakaria-domain.mjs https://zakaria.ai/`. It checks DNS delegation plus five versioned public files. Even a pass cannot prove registrar ownership, production readiness or live AI.

## Future connected application
The full React/Supabase/Groq application must independently pass locked dependency installation, typecheck, build, browser and disposable database tests, privacy/children/scholarly review and actual staging checks. A domain does not remove these requirements. A PWA on `zakaria.ai` can serve as the app; a native `.apk` or iOS App Store build is a separate project.

## References
- https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/
- https://pricing.registrar.cloudflare.com/
- https://www.nic.ai/faq
