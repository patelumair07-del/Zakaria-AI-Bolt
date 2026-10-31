# Zakaria AI — Product Differentiators

## Product direction

The aim is not to claim Zakaria AI is universally smarter than ChatGPT. It should be more useful for its defined audience by being deliberately Islamic-first, community-aware where information is verified, and stricter about religious evidence and boundaries.

## Differentiators to build around

### 1. Deen-first learning, not a general assistant

The app only answers Islamic/Deen topics and verified Zakaria community information. Its learning modes adapt explanation style without changing source standards or religious rulings.

### 2. Evidence and uncertainty are visible

- Retrieved Qur'an translations and supported hadith lookups display source metadata and explicitly describe the limits of retrieval.
- General explanations must not pretend a source was checked.
- Local mosque details are separated from general Islamic knowledge.
- Dynamic prayer times, announcements, events, services and schedules must be validated from approved current sources or shown as unverified.

### 3. Respectful scholar handoff

The assistant can help users prepare a question for a qualified scholar, while complex/personal rulings are escalated rather than answered as definitive fatwas. The local draft helper does not submit the question or claim that a scholar has been contacted.

### 4. Community navigation with no invented promises

The app can explain what to confirm about classes, Nikah, funeral arrangements, Shahada, volunteering, accessibility and youth learning. It must not imply that a service, place, timetable or named contact exists without approved evidence.

### 5. Safeguarding-first behaviour

Safety checks take precedence over the Islamic-only topic gate. Fixed, locally authored support responses are used for recognised categories; the optional second-stage classifier is only a secondary signal and not proof that all disclosures will be caught. Independent holdout tests from the masjid safeguarding lead are a release requirement.

### 6. Privacy by default

Avoid unnecessary personal-data collection, do not track children's learning progress by name before a child-data review, and do not store message content for analytics. Optional accounts and saved conversations require verified access controls, clear retention/deletion information and live deployment tests.

## Proposed next features, ordered by value and safety

1. **Approved visitor guide** — parking, wudu facilities, women's section, accessibility, first visit and Friday visit checklist. Publish only after committee review; distinguish general etiquette from confirmed building facilities and timings.
2. **Talk to a person directory** — verified official contact route, office hours and what to ask. No guessed numbers or implied live handoff.
3. **Trustee kill switch and status banner** — server-controlled pause plus “information may be out of date” status, with auditability and a fail-safe default.
4. **Answer feedback without storing message text** — optional useful/not useful and topic category only; no raw prompt, IP address, names or free-text content in analytics by default.
5. **Approved micro-learning packs** — short lessons, glossary, quizzes and flashcards based on reviewed content; no named-child progress tracking until privacy review.
6. **Accessibility validation** — keyboard-only flow, screen-reader labels, larger text and low-bandwidth checks on older mobile devices.

## Release rule

Do not advertise the project as better than a general AI in every domain, fully accurate, officially endorsed or ready for public safeguarding use. Demonstrate the difference through source transparency, Islamic topic focus, reviewed local content and measured independent test results. The full dependency install, typecheck, Vitest, production build, Supabase deployment checks and independent safeguarding review remain required before public launch.
