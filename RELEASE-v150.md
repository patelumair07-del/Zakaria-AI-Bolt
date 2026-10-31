# Zakaria AI v150 — Islamic Student Study Hub and familiar AI study workflow

## User request / approach

Zakaria AI should feel more like a useful AI assistant, specifically for Hifz, **Alim / Alimiyyah** (interpreting "slim" tentatively), **Sanatayn / Sanatain**, Qur'an/Naazirah, Tajweed, Arabic beginners and nearby Islamic learning subjects. Keep the simple v149 homepage. Do not claim ChatGPT parity, voice recognition, recitation certification or new backend AI availability.

## Evidence for terminology (read 31 October 2026)

- Zakaria Masjid's own Sanatain class information describes a two-year programme in Qur'an Tafsir, Seerah, Aqeedah and Fiqh: https://www.zakariamasjid.org.uk/sanatain-workshop-classes
- Sanatain / Sanatayn course names are commonly used for two-year foundational Islamic studies. The course structure is not uniform across institutions: https://www.madrasatulhaq.co.uk/sanatain/ and https://www.darulyasin.org.uk/sanatayn-course/
- These are background examples, not an official Zakaria AI curriculum, endorsement, enrolment integration or current class timetable.

## Implemented

- A prominent, readable **Student Study Hub** shortcut on Home, Start Here and desktop More navigation. Implemented within the already registered `learning-goals` route, now labelled `Student Study Hub`. This preserves **all 24 existing routes** and all seven main pages.
- Four school-agnostic courses: **Hifz**, **Alim / Alimiyyah**, **Sanatayn**, **Qur'an & Arabic beginners** (including Naazirah/Tajweed).
- Each study track has three private session checklist activities, a simple question/reveal flashcard, and three *fixed* study-partner prompts: **Explain step by step**, **Quiz me, one question at a time**, **Help me make a revision plan**.
- Hifz starts with **sabaq, sabqi and manzil** revision phases. These are self-reported tasks, not marks, automatic memorisation or tajweed assessment.
- A 90-character optional lesson reminder is **never uploaded, sent to Groq, saved in a database, or included in the prepared prompt**. All tracking remains within the open page and clears when the page unmounts.
- Prepared prompts open the existing chat composer and pre-select existing **Study Together** answer mode. They do **not** call `sendMessage` or an AI provider. The user can edit or decline, and chat-history sharing is explicitly reset to OFF.
- Older `DeenLearningGoals` remain accessible via an optional disclosure on the same page.
- Readable responsive CSS for desktop, mobile and existing forest/cream themes, explicit keyboard focus and labelled controls.
- An independent source + regression suite with **38 local checks**, integrated into the existing GitHub full CI and `npm run verify:offline`. Passing these alone is NOT launch approval.

## Already existing ChatGPT-like UX preserved

Multi-turn chat when the user explicitly opts to share previous messages, reply styles (quick/direct, Study Together, scholar-question preparation), copy/save answer, privately saved notes, source/trust panels, retries and feedback. These are not the same as full ChatGPT capabilities; **no live multimodal voice, photo understanding, document analysis, web browsing, or guaranteed hosted language model** is added by v150.

## Limitations / launch

The staging Edge handler was last inspected in v148 and was intentionally provider-disabled, so this revision **does not make generated live AI responses available**. Model correctness, cited Islamic sources, live-site account privacy, real voice recitation assessment, and actual user testing still need separate verification.

The user has not authorized a production deployment, PR merge, paid Groq canary, or mosque integration. No such action was taken.

Do not imply formal school qualification, official timetables, Hifz certification or teacher/Imam endorsement. AI generated explanations must remain subordinate to verified source text and qualified teachers.
