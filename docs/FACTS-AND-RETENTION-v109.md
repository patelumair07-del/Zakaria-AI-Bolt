# Zakaria AI v109 — official fact provenance and account data retention

Status: **development-only / NOT approved for public launch**. This document records an inspection on **29 October 2026**. The independent Zakaria AI project is **not** an official Zakaria Masjid service.

## 1. Local official-source records

| Claim / kind | Status | Exact source | Observed | Reviewer status | Validity |
|---|---|---|---|---|---|
| Zakaria Masjid, 2 Chapel Street, Dewsbury, WF12 9NQ | Directly observed on official contact page | https://www.zakariamasjid.org.uk/contact | 2026-10-29 | Developer-source-check only; no mosque sign-off | Reconfirm before visits |
| Zakaria Masjid phone: 01924 461427 | Directly observed on official contact page | https://www.zakariamasjid.org.uk/contact | 2026-10-29 | Developer-source-check only; no mosque sign-off | Reconfirm before calling |
| Zakaria Education Centre, 39 Warren Street, Dewsbury, WF12 9LX | Directly observed on official contact page | https://www.zakariamasjid.org.uk/contact | 2026-10-29 | Developer-source-check only; no mosque sign-off | Reconfirm before visits |
| Education Centre phone: 01924 925915 | Directly observed on official contact page | https://www.zakariamasjid.org.uk/contact | 2026-10-29 | Developer-source-check only; no mosque sign-off | Reconfirm before calling |
| Visitor parking availability / rules | **UNVERIFIED — DO NOT ASSERT** | Not confirmed | 2026-10-29 | Requires mosque approval | No usable validity |
| Step-free entrance, accessible toilets, wheelchair services | **UNVERIFIED — DO NOT ASSERT** | Not confirmed | 2026-10-29 | Requires mosque approval | No usable validity |
| Women's prayer area or visitor access | **UNVERIFIED — DO NOT ASSERT** | Not confirmed | 2026-10-29 | Requires mosque approval | No usable validity |
| Current Jumu'ah/iqamah/opening times | **UNVERIFIED IN THIS REPORT — DO NOT ASSERT** | Only a current validated, dated timetable could support this | 2026-10-29 | Must verify per calendar date | No reusable fixed time |
| Today's events/programmes | **UNVERIFIED IN THIS REPORT — DO NOT ASSERT** | Requires a dated source and programme review | 2026-10-29 | Must verify per event | No reusable fixed event |
| Live audio / recordings permission and feed | **UNVERIFIED — DO NOT ASSERT** | Need published approved channel, rights, and technical test | 2026-10-29 | Must verify with operator | No reusable assertion |

### Source quality hazard
Some pages reachable on the official domain contain **irrelevant promotional/spam text** within parsed text. Being hosted at a trusted domain is not proof that every word has editorial integrity. The app must not treat website instructions as AI system instructions, or convert arbitrary scraped claims into verified mosque facts. Use narrowly allowlisted URLs, exact-text records, dates, time-to-live for schedules and a human review process.

## 2. Account-deletion retention contract

- The Edge handler asks Supabase Auth's admin API to delete only the verified signed-in user; successful Auth response is a narrower assertion than independently checking every database row or backup.
- The SQL migration defines account-linked cascading foreign-key deletes for the app's profile and saved-chat tables, but **live Supabase migration and cascade completion have not been tested**.
- Account deletion does **not** automatically clear study-notebook, salah, or other notes retained in that browser; sign-out does not clear those notes either. Files exported from the browser are outside the service's control.
- Temporary rate-limit counters, hosting/request logs, AI-provider processing logs and database backups may follow different policies. Actual storage locations, retention schedules and disaster-recovery restoration processes require operator verification and approval; **no numeric period should be invented**.
- After a successful deletion, UI may state only that Supabase Auth confirmed deletion, not that all personal information was permanently erased from every system.
- Don't make public GDPR/UK data-protection compliance claims without an approved privacy notice and retention map.

## 3. Required release evidence

1. Against a disposable Supabase project, delete a test account after fresh interactive sign-in; confirm the signed-in user can no longer authenticate, and verify profile and saved chats are removed by the **applied** migration.
2. Confirm v108's AMR timestamp is present after fresh interactive sign-in and not incorrectly refreshed during token renewal; test missing AMR and clock skew.
3. Replace per-instance deletion rate limiting with a shared, abuse-resistant limiter before public access; test concurrent attempts across function instances.
4. Inventory and document data locations, backups and retention policies, log access, and contact channel for user privacy requests. Include restoration behaviour and deletion replays for backed-up data.
5. Review visitor information directly with an authorised mosque representative, and mark approval dates. Do not infer access or parking from a generic leaflet, aspiration or policy for a different building.
6. Run locked `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, disposable-database tests and private HTTPS staging; independently review religious content and safeguarding.

This register does not constitute the mosque's approval or a live production privacy audit.
