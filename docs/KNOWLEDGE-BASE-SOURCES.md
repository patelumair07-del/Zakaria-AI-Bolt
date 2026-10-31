# Zakaria AI knowledge base — source register

Last updated: 24 October 2026. This register documents the source-linked records shared by the frontend retrieval layer and Supabase chat edge function. The exact record count is generated from the shared knowledge file; older records retain their original review dates. “Verified” means the factual summary was checked against the cited page; it does **not** mean Zakaria Masjid has endorsed Zakaria AI.

## Source coverage and review boundaries

The shared knowledge file now includes distinct records for Rida Boys High School, Rida Girls High School, Rida Early Years Nursery, Zakaria Madrasah, SEND Madrasah, adult Islamic education (Sanatain), the Education Centre, da'wah ethics and responsible sharing of Islamic knowledge. New school profiles use each institution's own official site; local programme schedules, admissions availability, fees and places remain unconfirmed unless checked directly.

## Existing official-source records

| Record | Official source | What the AI may say | What it must not infer |
|---|---|---|---|
| Contact and locations | https://www.zakariamasjid.org.uk/contact | The two published addresses and telephone numbers | Opening hours or that details can never change |
| Service overview | https://www.zakariamasjid.org.uk/our-services and https://www.zakariamasjid.org.uk/about-us | Services and educational provision listed on the site | Current capacity, eligibility, fees, or appointment availability |
| Prayer timetable | https://www.zakariamasjid.org.uk/salaat-timetable | Where to find the official timetable | Today's prayer/Jumu'ah times unless checked from current timetable data |
| Nikah enquiry | https://www.zakariamasjid.org.uk/services/marriage | The page's stated enquiry routes and form status at review time | A confirmed booking, date, fee, or current policy without reconfirmation |
| Madrasah admissions | https://www.zakariamasjid.org.uk/zakaria-madrasah | The published age range and existence of an application/policy page | Current vacancies, class schedule, or acceptance of an individual application |
| Ladies Islamic classes | https://www.zakariamasjid.org.uk/ladies-islamic-classes | The page describes Tajweed, Qur'an tafseer and Hadith learning | Current timetable, capacity or registration status |
| Community mission | https://www.zakariamasjid.org.uk/about-us | Published aims around education, support, outreach and community | That a specific welfare service is currently available |
| Da'wah/Tabligh outreach enquiries | https://www.zakariamasjid.org.uk/about-us | The site mentions outreach in its stated aims | A current jamaat schedule, coordinator, departure date, or sign-up process |
| eMasjid Live recordings | https://www.zakariamasjid.org.uk/our-events | The official site links to live listening and past recordings | Copying, transcribing, training on or quoting recordings without permission |
| Rida education directory | https://www.zakariamasjid.org.uk/services | The official Services page lists Rida Early Years Nursery, Rida Boys High School and Rida Girls High School | Current admissions, fees, vacancies, term dates, or policies without checking the institution's own source |
| Rida Boys High School profile | https://rbhs.org.uk/ | Published overview, age range 11–16, public contact details | Current admissions, fees, places, policies or vacancies |
| Rida Girls High School profile | https://rghs.org.uk/ | Published overview, age range 11–16, public contact details | Current admissions, fees, places, policies or vacancies |
| Rida Early Years Nursery profile | https://ridanursery.org.uk/ | Published educational approach and contact route | Current age eligibility, funded hours, fees, opening times or places |
| Zakaria Madrasah learning pathways | https://www.zakariamasjid.org.uk/zakaria-madrasah | Published application route and Nazarah/Hifz timetable links; page states ages 4–13 | Current places, individual acceptance, fees or schedule without reconfirmation |
| SEND Madrasah enquiry | https://www.zakariamasjid.org.uk/send-madressah | The official page describes an inclusive Islamic learning provision | Current operation, session times, capacity or individual suitability |
| Sanatain adult education | https://www.zakariamasjid.org.uk/sanatain-workshop-classes | The page describes topics including tafsir, Seerah, Aqeedah and Fiqh | Historical schedule, current enrolment or capacity |
| Da'wah educational summaries | Qur'an 16:125, 12:108, 41:33; Sahih al-Bukhari 3461 (numbering may vary) | Short educational guidance with explicit primary-text references | A complete tafsir, fatwa, scholarly consensus or a current local Tabligh programme |
| WhatsApp communications page | https://www.zakariamasjid.org.uk/whatsapp | The page describes brothers' and sisters' WhatsApp groups and notes some groups as full | Reproducing group invite links from the page; current page contained suspicious third-party injected links |
| Events directory | https://www.zakariamasjid.org.uk/our-events and https://www.zakariamasjid.org.uk/special-events | The pages exist as official event-navigation destinations | Current dates, speakers, cancellations or schedules where readable current details were not available |
| Shahada / funeral / Ask Imam | https://www.zakariamasjid.org.uk/our-services | The official Services page lists these enquiry categories | Specific processes, appointments, availability, response times, fees or guarantees not visible in the reviewed directory |

## Refresh policy

- Re-check this register and each linked page at least every 90 days, and immediately when the mosque announces a change.
- Treat prayer times, Jumu'ah times, events, cancellations, class schedules, fees, opening hours, and service availability as live data. Do not encode them as permanent facts.
- Keep the source URL with every record and include it in relevant answers where useful.
- Never represent this project as an official mosque service or imply mosque endorsement.
- eMasjid Live recordings are not ingested by this project. Obtain written permission from the rights holder/content producer and use an approved method before considering recordings or transcripts for retrieval.
- Before publishing, ask an authorised Zakaria Masjid representative to review these records and replace the “Zakaria AI source review” reviewer label with an actual named/role-based approver only if they approve it.

## Not yet verified

Current Tabligh activities and sign-up arrangements; current class timetables and places; live Jumu'ah timetable data integration; current funeral and Shahada procedures; current accessibility details; current welfare/mental-wellbeing referral arrangements; current donations/payment routes. The assistant should say these details are not confirmed in its knowledge base and point users to the official site or published phone numbers.


## Security note from this review (22 October 2026)

The official site's WhatsApp and event pages returned suspicious unrelated third-party links in their rendered page content, including apparent spam/SEO injection. This review deliberately does **not** copy or surface those external links. The knowledge base only stores official-domain page URLs as sources. Before using any external join, donation/payment, download, or media URL, an administrator should independently verify that it is controlled by the intended provider and authorised by the mosque. This is a source-integrity warning, not a claim about who caused the injection.

## Review status and implementation notes

- The shared source records are consumed by both the frontend knowledge retrieval module and the Supabase edge-function chat context. Rida directory records use `official-zakaria` provenance, while institution-owned school/nursery profiles use `official-rida` provenance and are allowed only from the allowlisted official Rida domains. Tabligh educational records cite primary-text references; they are not treated as official mosque programme announcements.
- Retrieval is keyword-based, not semantic search, and a source-reviewed summary is not an independent fact-check of every possible answer.
- The timetable page is a trusted route to the official timetable, but the application does not yet fetch and parse the current PDF or live timetable. The chatbot must link users to the official page rather than state today's prayer times from memory.
- Pages whose detail text could not be reliably retrieved (Shahada, Funeral, Ask Imam, Regular Programmes) are represented only as directory/enquiry routes with explicit limitations, not as confirmed service procedures.
- “Verified” means the cited statement is supported by the cited public page as observed on the review date. It does not mean mosque staff approved the record or endorsed this project.


## Live source checks added — 22 October 2026

- Prayer-time questions now trigger a server-side fetch of the official homepage (`https://www.zakariamasjid.org.uk/`). The parser accepts only a recognisable timetable whose visible date matches the current `Europe/London` date, and requires all five daily prayers with valid time fields before exposing any time to the model. A stale, incomplete, malformed, oversized, redirected-off-domain, or unreachable page results in an explicit unverified response instead of guessed times.
- Events/announcement questions trigger a server-side fetch of `https://www.zakariamasjid.org.uk/our-events`. At review time, the page returned a shortcode placeholder rather than readable event entries. The integration explicitly states that this does not mean there are no events; it links to the official events/social feeds pages and never fabricates event details.
- The integration does not ingest arbitrary page content, third-party links, social embeds, recordings, or page instructions. It extracts only a narrow set of timetable fields. The event feed is intentionally fail-closed until a stable structured official event schema can be validated.
- Live fetches run only for relevant questions, with a 4.5-second timeout, official-host redirect check, and a 500 KB response cap. The model receives a compact data-only source block and must preserve the date and begins/jamaat distinction.
- This is an application-level source integration, not mosque endorsement. It requires deployment of the updated Supabase edge function before live chat uses it.

## Structured event-feed support — 22 October 2026

- The live event parser now accepts either machine-readable `schema.org/Event` JSON-LD (only when the organiser is identified as Zakaria or the event URL is HTTPS on the exact official host) or date-bearing event cards in the recognised CMS card markup.
- Entries without a valid ISO date, entries dated before today's Europe/London date, unverified external JSON-LD events, duplicates, and oversized pages are excluded. The model receives only title/date/source and is told not to infer venue, speaker, time, booking, or cancellation status.
- Public web extraction of the official `Our Events` page on 22 October 2026 returned a `[trx_sc_events ...]` shortcode placeholder, not a structured current event feed. Therefore the live result remains a safe “could not verify current event details” response until the site publishes readable cards or JSON-LD.
- A live probe is available as `npm run check:zakaria-live`. It must be run in a network-enabled environment before deployment. The current workspace cannot resolve the official domain through direct raw HTTP, so no claim is made that raw production HTML has been integration-tested here.


## Tabligh educational framework sources — reviewed 24 October 2026

These are independent Tablighi Jamaat educational resources, **not official Zakaria Masjid sources or endorsements**. They are used only for explaining movement-specific frameworks, not for asserting Zakaria's current programme or issuing a fatwa.

- Six Points of Tabligh: https://tablighi-jamaat.com/en/the-6-points-tabligh/
- Five A'maals of the Masjid: https://cdn.tablighi-jamaat.com/en/5-amal-of-masjid/

The content distinguishes the Six Points from the Five Pillars and from the full scope of Islam. The Five Masjid A'maals are framed as organisational practices; local wording and schedules vary, and the frequently cited 2.5-hour daily target is not presented as a universal religious obligation. Gasht/da'wah guidance prioritises consent, privacy, safeguarding and local authorisation. Current Zakaria Masjid schedules, jamaat departure times, coordinators and registrations remain unverified unless confirmed by current official Zakaria channels.
