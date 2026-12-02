# Daily Deen editorial source review register

**Prepared:** 2 December 2026  
**Branch:** `recovery/product-baseline-audit-20261130`  
**Purpose:** Turn the current Qur'anic dua and daily reflection content into a finite, reviewable editorial task before any public launch.

## Important status

**Editorial status: NOT REVIEWED / NOT APPROVED.**

The automated checks currently verify local data shape, non-empty Arabic/transliteration/meaning/context, reference-to-URL path consistency, and that links use HTTPS on Quran.com or Sunnah.com. Those checks do **not** verify:
- that the Arabic text is letter-for-letter correct against a trusted mushaf;
- that a selected excerpt includes all relevant wording or correct verse boundaries;
- transliteration accuracy;
- translation accuracy or whether a rendering is a paraphrase;
- context, tafsir, sabab al-nuzul, or the way a verse is applied;
- hadith wording, collection numbering, variant narrations, grading, or scholarly interpretation.

A valid-looking source URL is not proof of religious accuracy. No entry should be labelled “verified”, “authentic”, or “scholar approved” until a qualified reviewer has checked it and the review record is retained.

## Review protocol

For every item, a qualified reviewer should:
1. Open the linked source and confirm the exact chapter/verse or collection/number.
2. Compare the Arabic text character by character against a trusted primary text.
3. Check the full surrounding passage/narration, not only the selected excerpt.
4. Review transliteration and English meaning; label paraphrases clearly.
5. Check the explanatory context and remove overconfident or unsupported applications.
6. Record reviewer, credentials/role, date, source edition, decision, and any correction.
7. Re-run the automated checks after corrections.

## A. Dua of the Day library — 36 Qur'anic entries

All 36 currently point to Quran.com using a URL derived from the stored chapter and verse. Each item requires the full review protocol above.

1. [ ] Qur'an 2:201
2. [ ] Qur'an 3:8
3. [ ] Qur'an 7:23
4. [ ] Qur'an 20:25–28
5. [ ] Qur'an 20:114
6. [ ] Qur'an 21:87
7. [ ] Qur'an 25:74
8. [ ] Qur'an 14:41
9. [ ] Qur'an 28:24
10. [ ] Qur'an 2:127
11. [ ] Qur'an 2:128
12. [ ] Qur'an 2:250
13. [ ] Qur'an 3:38
14. [ ] Qur'an 3:53
15. [ ] Qur'an 3:147
16. [ ] Qur'an 3:191
17. [ ] Qur'an 3:193
18. [ ] Qur'an 4:75
19. [ ] Qur'an 5:83
20. [ ] Qur'an 7:126
21. [ ] Qur'an 10:85
22. [ ] Qur'an 11:47
23. [ ] Qur'an 14:40
24. [ ] Qur'an 17:24
25. [ ] Qur'an 18:10
26. [ ] Qur'an 21:83
27. [ ] Qur'an 23:29
28. [ ] Qur'an 26:83
29. [ ] Qur'an 27:19
30. [ ] Qur'an 28:21
31. [ ] Qur'an 37:100
32. [ ] Qur'an 40:7
33. [ ] Qur'an 59:10
34. [ ] Qur'an 60:5
35. [ ] Qur'an 66:8
36. [ ] Qur'an 71:28

## B. Daily Reflection — Qur'an references

1. [ ] Qur'an 94:5–6 (Surah Ash-Sharh)
2. [ ] Qur'an 2:286 (Surah Al-Baqarah)
3. [ ] Qur'an 3:134 (Surah Aal 'Imran)
4. [ ] Qur'an 49:13 (Surah Al-Hujurat)
5. [ ] Qur'an 16:90 (Surah An-Nahl)
6. [ ] Qur'an 39:53 (Surah Az-Zumar)
7. [ ] Qur'an 2:152 (Surah Al-Baqarah)

## C. Daily Reflection — Hadith references

1. [ ] Sahih al-Bukhari 1
2. [ ] Sahih al-Bukhari 6464
3. [ ] Sahih al-Bukhari 6114
4. [ ] Sahih al-Bukhari 13
5. [ ] Sahih al-Bukhari 6021
6. [ ] Sahih Muslim 2699
7. [ ] Sahih Muslim 2586

For the hadith entries, confirm the exact collection numbering, complete wording, variants and grading using a reliable hadith source and qualified reviewer. Do not assume a collection reference alone resolves authenticity or interpretation.

## Current automated evidence

- `scripts/smoke-daily-dua.mjs`: checks 36 entries, Arabic script presence, transliteration/meaning/context fields, reference formatting, HTTPS source domain and reference-path binding, daily rotation, search, favourites, completion and streak behaviour, plus basic UI contracts.
- `scripts/smoke-daily-dua-property-matrix.mjs`: exercises 89,814 deterministic property assertions, including source/reference binding and local-date behaviour.
- `scripts/smoke-age-and-daily-deen.mjs`: checks the seven daily Qur'an/Hadith reference fields and age-group reflections.
- These are software/data-contract checks, not a religious editorial review.

## Release rule

Keep the content available only as clearly attributed, source-linked educational material with the existing disclaimers. Do not claim the collection has been religiously verified. If a qualified reviewer cannot be arranged, keep the editorial status visibly unapproved and avoid expanding the content catalogue.
