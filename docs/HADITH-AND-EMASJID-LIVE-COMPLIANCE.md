# Hadith retrieval and eMasjid Live — permission and verification gates

Last checked: 24 October 2026.

## Hadith retrieval

A **narrow, server-side exact-reference lookup is now implemented in source, but it is not live-key-tested or approved for release**. It accepts one explicit number for six supported collection slugs (Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i and Ibn Majah). It validates collection, number, English text, response size/content type and reported grades; refuses ambiguous or unsupported collection references; keeps the API key on the Edge Function; and provides mocked tests. It does not search by topic, resolve edition-specific alternate numbering, or independently authenticate hadith. Existing general answer citation safeguards remain in place.

The official Sunnah.com API offers only a portion of its data and requires an API key requested through its official project process. Store it only as the Supabase Edge Function secret `SUNNAH_COM_API_KEY`, never in `VITE_*` variables, the browser, or a source-control file.

Before considering the integration complete:

1. Request an API key from the official Sunnah.com API project and confirm permitted use, quotas and attribution requirements.
2. Verify exact supported collection slugs and returned schema against the live API with a non-production key, including missing records, status errors, rate limiting and timeouts.
3. Ask a qualified reviewer to check corpus scope, English wording, grading labels, edition/numbering caveats, attribution and the boundary between source retrieval and a religious ruling.
4. Only present grades returned by the API. If no grade is included, the UI states that none was returned and does not infer one.

Official documentation: https://beta.sunnah.com/developers and https://github.com/sunnah-com/api/blob/master/spec.v1.yml.

## eMasjid Live recordings

No recordings have been downloaded, transcribed, copied into the knowledge base, or used to train a model in this project.

The eMasjid Live FAQ says recordings are for personal listening and subject to copyright, that third-party/raw-stream use and relaying are not permitted, and that other uses require contacting the content producer. Therefore, the app must not scrape audio, access raw streams, relay recordings, bulk-download or transcribe them without express written permission and an approved usage method. If permission is obtained, keep a record of the rights holder, permitted media, permitted processing (including transcription/embedding), attribution, retention/deletion rules, and any limits on quoting. Prefer an official embed/player for listening features where permitted; an embed is not permission to ingest content into a model.

Official policy: https://emasjidlive.co.uk/frequently-asked-questions/ and provider information: https://emasjidlive.co.uk/masjids/.

## Release gate

The hadith **code path and mocked tests are implemented**, but real API access and qualified content sign-off remain outstanding. The eMasjid source record remains a signpost only. Neither task should be marked fully complete merely because a public page or recording can be viewed/listened to.
