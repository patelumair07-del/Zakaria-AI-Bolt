# Native 24-route acceptance audit

**Baseline:** `zakaria-v158-privacy-navigation-release-qa` at `4ea6d9a556e5f5fc58beb4b2b2a3b57a48d08a85`.
**Source:** `src/features/navigation/full-tabs.ts`, `src/features/navigation/main-pages.ts`, `src/App.tsx`.

The source contains 24 actual tab destinations and seven designated primary pages. The group headings are not counted as routes. Each destination is mapped in the React application; this is source-level mapping evidence, not proof that the route has passed user acceptance.

| Route ID | Page | Current native implementation | Acceptance status | Required test / evidence |
|---|---|---|---|
| `home` | Home | Hero, HomeQuickStart, progressive FeatureDirectory | **NOT AUDITED** | Audit home content, quick actions, responsive navigation and empty states. |
| `start-here` | Start Here | StartHere, GuidedStart | **NOT AUDITED** | Verify every pathway, onboarding state and all outbound destinations. |
| `chat` | Ask Zakaria AI | ChatSection, QuestionBuilder, useZakariaChat, provider + Edge function | **NOT AUDITED** | Test real provider boundary, source grounding, context consent, cancellation, retries and safeguarding. |
| `daily-deen` | Daily Reflection | DailyDeen | **NOT AUDITED** | Verify content provenance, age modes, reflection privacy and lifecycle clearing. |
| `quran-references` | Qur’an References | QuranReferenceExplorer, Qur’an retrieval helpers | **NOT AUDITED** | Verify exact references, returned Arabic/translation, attribution, bounds and failure states. |
| `hadith-guide` | Hadith Study Guide | HadithStudyGuide, hadith lookup helpers | **NOT AUDITED** | Verify retrieval availability, source identity, grading claims and no invented narration. |
| `duas` | Duas | DailyDua | **NOT AUDITED** | Audit every displayed dua, Arabic, translation, reference and interaction. |
| `surah` | Surah Practice | SurahPractice | **NOT AUDITED** | Verify practice logic, answer feedback, accessibility and any progress claims. |
| `explore` | Explore | ExploreHighlights, FeatureDirectory, OriginalVisionLibrary, UnifiedProjectHistory, Pathways | **NOT AUDITED** | Verify every link, original catalogue accuracy, categories and pathway interactions. |
| `learning-goals` | Student Study Hub | StudentStudyHub, DeenLearningGoals | **NOT AUDITED** | Test Hifz/Alimiyyah/Sanatayn/Arabic flows, session integrity, teacher-aware wording and optional progress storage. |
| `activities` | Guided Activities | DeenActivityHub | **NOT AUDITED** | Audit all activity prompts for provenance, safe framing, usability and persistence. |
| `source-review` | Source Checker | SourceReviewDesk | **NOT AUDITED** | Verify intake is pending-only, metadata validation, review ownership and no self-approval. |
| `deen-tools` | Deen tools | DeenPracticeTools | **NOT AUDITED** | Verify counters, reflections, daily practice tools and storage/privacy boundaries. |
| `salah` | Salah Tracker | SalahTracker | **NOT AUDITED** | Verify personal-only tracking, account isolation, reset/delete and no unsupported timetable claims. |
| `jamaat` | Prayer Times | JamaatDashboard | **NOT AUDITED** | Confirm live data is not claimed without an authorised current source; verify beginning vs congregation times. |
| `updates` | Community | CommunityHub | **NOT AUDITED** | Verify directory vs live feed distinction, announcements, services and safeguarding routes. |
| `visitor` | Visitor Guide | VisitorGuide | **NOT AUDITED** | Verify official facts, visitor etiquette and contacts against current authorised sources. |
| `scholar` | Ask a Scholar | ScholarQuestionPrep | **NOT AUDITED** | Verify referral wording, privacy and no implication of a direct scholar service. |
| `journey` | Your Journey | JourneyDashboard | **NOT AUDITED** | Verify all progress is private/session-only unless consented and no religious merit scores. |
| `notebook` | Study Notebook | StudyNotebook | **NOT AUDITED** | Test account scoping, import/export, deletion, storage failures and localStorage disclosure. |
| `account` | My Account | AccountPanel, SavedConversations | **NOT AUDITED** | Test real auth, expiry, recovery, deletion, account switching and saved chat isolation. |
| `how-it-works` | How It Works | HowItWorks | **NOT AUDITED** | Verify all descriptions match actual provider, retrieval, storage and review behaviour. |
| `help` | Help & Privacy | HelpAndPrivacy | **NOT AUDITED** | Review policy accuracy, retention, deletion, minors, escalation and contact information. |
| `about` | About Zakaria AI | About | **NOT AUDITED** | Verify identity, limitations, independent-service disclaimer and no implied mosque endorsement. |

## Route-level completion rule

A route passes only when: (1) it is reachable through navigation and direct-link/hash restoration; (2) its primary task works; (3) loading, empty, invalid, error and retry states are usable; (4) keyboard and screen-reader navigation are acceptable; (5) mobile layouts are checked at narrow and wide sizes; (6) any data persistence, account boundary and source provenance are tested; and (7) exact-head browser evidence is recorded.

Do not use the 24/24 source mapping count as a 24/24 completion claim. The seven primary destinations are `daily-deen`, `journey`, `chat`, `explore`, `how-it-works`, `updates` and `start-here`.
