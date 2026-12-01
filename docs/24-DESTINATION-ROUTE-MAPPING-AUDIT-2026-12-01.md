# Canonical 24-destination route mapping audit — 1 December 2026

**Candidate:** `recovery/product-baseline-audit-20261130` (PR #42, draft and unmerged)
**Baseline:** recovered PR #20 React application.
**Method:** compare `TAB_GROUPS` / `ALL_TABS` in `src/features/navigation/full-tabs.ts` with the conditional route mounts in `src/App.tsx`. This is a static source audit, not a browser acceptance certificate.

## Destination mapping

| ID | Navigation label | App route implementation |
|---|---|---|
| `home` | Home | `Hero`, `HomeQuickStart`, collapsed `FeatureDirectory` |
| `start-here` | Start Here | `StartHere`, `GuidedStart`, `ShareDemo` |
| `chat` | Ask Zakaria AI | `ChatSection`, `QuestionBuilder`, App-owned `useZakariaChat` state |
| `daily-deen` | Daily Reflection | `DailyDeen`, App-owned session-only `ReflectionDraft` |
| `quran-references` | Qur’an References | lazy-loaded `QuranReferenceExplorer` |
| `hadith-guide` | Hadith Study Guide | lazy-loaded `HadithStudyGuide` |
| `duas` | Duas | `DailyDua` |
| `surah` | Surah Practice | lazy-loaded `SurahPractice` |
| `explore` | Explore | `ExploreHighlights`, `FeatureDirectory`, optional `OriginalVisionLibrary` / `UnifiedProjectHistory`, `Pathways` |
| `learning-goals` | Student Study Hub | persistent `StudentStudyHub` workspace; optional `DeenLearningGoals` disclosure |
| `activities` | Guided Activities | lazy-loaded `DeenActivityHub` |
| `source-review` | Source Checker | lazy-loaded `SourceReviewDesk` |
| `deen-tools` | Deen tools | `DeenPracticeTools` |
| `salah` | Salah Tracker | `SalahTracker` |
| `jamaat` | Prayer Times | lazy-loaded `JamaatDashboard` |
| `updates` | Community | lazy-loaded `CommunityHub` with alerts, official contact, enquiry preparation and directory components |
| `visitor` | Visitor Guide | `VisitorGuide` |
| `scholar` | Ask a Scholar | lazy-loaded `ScholarQuestionPrep` |
| `journey` | Your Journey | `JourneyDashboard` with App-owned session state |
| `notebook` | Study Notebook | lazy-loaded `StudyNotebook`, App-owned local notebook state |
| `account` | My Account | separately mounted, hidden-when-inactive `AccountPanel` |
| `how-it-works` | How It Works | `HowItWorks` |
| `help` | Help & Privacy | `HelpAndPrivacy` |
| `about` | About Zakaria AI | `About` |

## Findings

- The registry contains **24 unique destination IDs** across six navigation groups, including Home and Account.
- Each ID has an App mounting path. Account is intentionally mounted separately and hidden when inactive so session state is preserved.
- The Student Study Hub is also kept mounted in a hidden workspace during navigation; this is intentional state preservation.
- Secondary tools are lazy-loaded where appropriate. A loading boundary and page-level error boundary are present in the main route shell.
- The full directory excludes Home from its tool count and searches labels/descriptions locally in the browser.
- The existing v100 smoke suite checks central registry uniqueness, hash routing, Back/Forward, navigation semantics, App-owned chat state, hidden account mounting and several page-specific mappings.
- Added `scripts/smoke-all-destination-mounts.mjs` to assert every registry ID maps to an App route, and to assert the 24-ID count and uniqueness. It is registered in `scripts/verify-offline.mjs`.

## Not proven by this mapping

- That every control on every page works correctly in a real browser.
- That every lazy-loaded route succeeds under slow, offline or failing network conditions.
- That every route has complete empty, error and loading states.
- That all mobile layouts, keyboard paths and screen-reader announcements are usable.
- That local mosque information, Islamic content, translations or hadith classifications are correct or currently authorised.
- That Supabase, authentication, AI provider calls or live data integrations work in production.

**Status:** all 24 route identities are mapped in source and covered by a new static regression contract. Route-level interactive acceptance and live-service certification remain outstanding.
