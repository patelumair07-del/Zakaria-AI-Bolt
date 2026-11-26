# RC86 — Time-aware incoming Qur'an reference parsing

## Defect

The incoming-message parser accepted any valid numeric N:N/N.N pattern without checking whether the surrounding text described a clock time. A message such as "My lesson starts at 15:30" could therefore be treated as Surah 15, ayah 30 and trigger an unrelated verse lookup.

## Correction

The browser parser and Supabase edge parser now share the same time classifier. It rejects likely clock expressions identified by:

- AM/PM, common timezone, hour and o'clock suffixes
- Temporal prepositions and schedule verbs immediately before the numeric value
- Nearby schedule subjects such as class, meeting, lesson, prayer, session, event or appointment
- Time-of-day and weekday wording immediately after the value

Explicit Surah and Qur'an-prefixed references remain high-confidence. The parser scans all candidate matches, so rejecting an earlier clock time does not hide a later valid verse reference in the same message.

## Regression coverage

- "My lesson starts at 15:30." is not a verse lookup
- "The meeting is at 3:15 PM." and "3:15 p.m." are not verse lookups
- "Prayer time: 15.30" and "Meeting 3:15" are not verse lookups
- A question containing "3:15 PM" followed by "2:255" still extracts "2:255"
- Existing explicit numeric, "Surah X verse Y", and Qur'an-prefixed references remain supported

The Node edge-security audit compares the client and edge helper, parser and pattern set.

## Release boundary

This is source-level hardening. The Supabase function has not been deployed and live AI remains unconfigured. A successful Vercel preview build does not replace authenticated browser/accessibility QA.
