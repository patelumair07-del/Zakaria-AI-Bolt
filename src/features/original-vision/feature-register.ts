/** v153: track exactly 100 original-vision requirements; not 100 completed functions. */
import type { NavSection } from "../navigation/full-tabs";
export type VisionFeature = { id: string; category: string; title: string; detail: string; origin: "recovered" | "proposed"; status: "linked-page" | "official-source" | "planned"; route?: NavSection; officialUrl?: string };
export const ORIGINAL_VISION_100: ReadonlyArray<VisionFeature> = [
  {
    "id": "ZK-01-01",
    "category": "Original pages",
    "title": "Daily Reflection",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "daily-deen"
  },
  {
    "id": "ZK-01-02",
    "category": "Original pages",
    "title": "Your Journey",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "journey"
  },
  {
    "id": "ZK-01-03",
    "category": "Original pages",
    "title": "Ask Zakaria AI",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-01-04",
    "category": "Original pages",
    "title": "Explore Islamic learning",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "explore"
  },
  {
    "id": "ZK-01-05",
    "category": "Original pages",
    "title": "How It Works",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "how-it-works"
  },
  {
    "id": "ZK-01-06",
    "category": "Original pages",
    "title": "Community",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-01-07",
    "category": "Original pages",
    "title": "Start Here",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "start-here"
  },
  {
    "id": "ZK-01-08",
    "category": "Original pages",
    "title": "Simple Home dashboard",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "home"
  },
  {
    "id": "ZK-01-09",
    "category": "Original pages",
    "title": "Help and Privacy",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "help"
  },
  {
    "id": "ZK-01-10",
    "category": "Original pages",
    "title": "Urdu interface",
    "detail": "Translate controls but do not automatically rewrite scripture.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-02-01",
    "category": "AI conversations",
    "title": "Islamic-only general chat",
    "detail": "Allow all Islamic topics, not only student course subjects.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-02",
    "category": "AI conversations",
    "title": "Guided Study mode",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-03",
    "category": "AI conversations",
    "title": "Scholar-prep mode",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "scholar"
  },
  {
    "id": "ZK-02-04",
    "category": "AI conversations",
    "title": "Consent-based chat context",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-05",
    "category": "AI conversations",
    "title": "Stop response",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-06",
    "category": "AI conversations",
    "title": "Retry after error",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-07",
    "category": "AI conversations",
    "title": "Saved chats",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "account"
  },
  {
    "id": "ZK-02-08",
    "category": "AI conversations",
    "title": "Copy and save answers",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "chat"
  },
  {
    "id": "ZK-02-09",
    "category": "AI conversations",
    "title": "Admit uncertainty",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "how-it-works"
  },
  {
    "id": "ZK-02-10",
    "category": "AI conversations",
    "title": "Report inaccurate citations",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "source-review"
  },
  {
    "id": "ZK-03-01",
    "category": "Sources and worship",
    "title": "Exact Quran verse retrieval",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "quran-references"
  },
  {
    "id": "ZK-03-02",
    "category": "Sources and worship",
    "title": "Arabic Quran text",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "quran-references"
  },
  {
    "id": "ZK-03-03",
    "category": "Sources and worship",
    "title": "Verified Quran translation",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "quran-references"
  },
  {
    "id": "ZK-03-04",
    "category": "Sources and worship",
    "title": "Hadith source checks",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "hadith-guide"
  },
  {
    "id": "ZK-03-05",
    "category": "Sources and worship",
    "title": "Hadith grading guidance",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "hadith-guide"
  },
  {
    "id": "ZK-03-06",
    "category": "Sources and worship",
    "title": "Daily duas",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "duas"
  },
  {
    "id": "ZK-03-07",
    "category": "Sources and worship",
    "title": "Dhikr counter",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "deen-tools"
  },
  {
    "id": "ZK-03-08",
    "category": "Sources and worship",
    "title": "Salah reflection tracker",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "salah"
  },
  {
    "id": "ZK-03-09",
    "category": "Sources and worship",
    "title": "Surah recognition practice",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "surah"
  },
  {
    "id": "ZK-03-10",
    "category": "Sources and worship",
    "title": "Scholar referral",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "scholar"
  },
  {
    "id": "ZK-04-01",
    "category": "Student courses",
    "title": "Separate Student Study Hub",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-02",
    "category": "Student courses",
    "title": "Hifz Sabaq",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-03",
    "category": "Student courses",
    "title": "Hifz Sabqi",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-04",
    "category": "Student courses",
    "title": "Hifz Manzil",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-05",
    "category": "Student courses",
    "title": "Alimiyyah lessons",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-06",
    "category": "Student courses",
    "title": "Sanatayn course",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-07",
    "category": "Student courses",
    "title": "Naazirah learning",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-08",
    "category": "Student courses",
    "title": "Tajweed teacher practice",
    "detail": "Do not claim automated pronunciation grading or certification.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-09",
    "category": "Student courses",
    "title": "Arabic foundations",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-04-10",
    "category": "Student courses",
    "title": "Revision flashcards",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-05-01",
    "category": "Zakaria education",
    "title": "Zakaria Madrasah",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://www.zakariamasjid.org.uk/zakaria-madrasah"
  },
  {
    "id": "ZK-05-02",
    "category": "Zakaria education",
    "title": "Zakaria Education Centre",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://www.zakaria.org.uk/"
  },
  {
    "id": "ZK-05-03",
    "category": "Zakaria education",
    "title": "Rida Boys High School",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://rbhs.org.uk/"
  },
  {
    "id": "ZK-05-04",
    "category": "Zakaria education",
    "title": "Rida Girls High School",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://rghs.org.uk/"
  },
  {
    "id": "ZK-05-05",
    "category": "Zakaria education",
    "title": "Rida Early Years Nursery",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://ridanursery.org.uk/"
  },
  {
    "id": "ZK-05-06",
    "category": "Zakaria education",
    "title": "Paradise Primary",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "official-source",
    "officialUrl": "https://www.zakaria.org.uk/"
  },
  {
    "id": "ZK-05-07",
    "category": "Zakaria education",
    "title": "SEND Madrasah",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-05-08",
    "category": "Zakaria education",
    "title": "Ladies classes",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-05-09",
    "category": "Zakaria education",
    "title": "Holiday courses and workshops",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-05-10",
    "category": "Zakaria education",
    "title": "University and career mentoring",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-06-01",
    "category": "Zakaria Masjid",
    "title": "Verified masjid introduction",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "visitor"
  },
  {
    "id": "ZK-06-02",
    "category": "Zakaria Masjid",
    "title": "Official contact details",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "visitor"
  },
  {
    "id": "ZK-06-03",
    "category": "Zakaria Masjid",
    "title": "Salah beginning timetable",
    "detail": "Verify source date; distinguish prayer start from jamaat.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "jamaat"
  },
  {
    "id": "ZK-06-04",
    "category": "Zakaria Masjid",
    "title": "Jamaat timetable",
    "detail": "Display congregation timing only after official date confirmation.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "jamaat"
  },
  {
    "id": "ZK-06-05",
    "category": "Zakaria Masjid",
    "title": "Visitor etiquette",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "visitor"
  },
  {
    "id": "ZK-06-06",
    "category": "Zakaria Masjid",
    "title": "Shahada support",
    "detail": "Link to qualified human support; avoid fake service guarantees.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-06-07",
    "category": "Zakaria Masjid",
    "title": "Nikah services",
    "detail": "Use official appointment or contact information only.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-06-08",
    "category": "Zakaria Masjid",
    "title": "Janazah and funerals",
    "detail": "Provide respectful referrals to confirmed services.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-06-09",
    "category": "Zakaria Masjid",
    "title": "Qualified talks and scholars",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-06-10",
    "category": "Zakaria Masjid",
    "title": "eMasjid Live recordings",
    "detail": "Get permission before integrating live feeds or recordings.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-07-01",
    "category": "Community and outreach",
    "title": "Dawah and tabligh",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "explore"
  },
  {
    "id": "ZK-07-02",
    "category": "Community and outreach",
    "title": "Verified announcements",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-03",
    "category": "Community and outreach",
    "title": "Volunteer and charity work",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-04",
    "category": "Community and outreach",
    "title": "Welfare and food support",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-05",
    "category": "Community and outreach",
    "title": "Youth activities",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-06",
    "category": "Community and outreach",
    "title": "Women and girls activities",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-07",
    "category": "Community and outreach",
    "title": "Family mentoring",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-08",
    "category": "Community and outreach",
    "title": "Wellbeing and counselling",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-09",
    "category": "Community and outreach",
    "title": "Sport and trips",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "updates"
  },
  {
    "id": "ZK-07-10",
    "category": "Community and outreach",
    "title": "Community source reviews",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "source-review"
  },
  {
    "id": "ZK-08-01",
    "category": "Daily practice",
    "title": "Five daily amaals",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "deen-tools"
  },
  {
    "id": "ZK-08-02",
    "category": "Daily practice",
    "title": "Amaal completion progress",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "deen-tools"
  },
  {
    "id": "ZK-08-03",
    "category": "Daily practice",
    "title": "Daily reflection progress",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "daily-deen"
  },
  {
    "id": "ZK-08-04",
    "category": "Daily practice",
    "title": "Hifz progress bar",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-08-05",
    "category": "Daily practice",
    "title": "Alimiyyah progress bar",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-08-06",
    "category": "Daily practice",
    "title": "Sanatayn progress bar",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-08-07",
    "category": "Daily practice",
    "title": "Arabic progress bar",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "learning-goals"
  },
  {
    "id": "ZK-08-08",
    "category": "Daily practice",
    "title": "IP project progress bar",
    "detail": "Show Not measured until definition and numeric method confirmed.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-08-09",
    "category": "Daily practice",
    "title": "LPR or PLR progress bar",
    "detail": "Do not conflate labels or fabricate measured percentages.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-08-10",
    "category": "Daily practice",
    "title": "Opt-in Salah reminders",
    "detail": "Never assume mosque timing; background push requires infrastructure.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-09-01",
    "category": "Privacy and accounts",
    "title": "Optional account creation",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "account"
  },
  {
    "id": "ZK-09-02",
    "category": "Privacy and accounts",
    "title": "Saved conversations by account",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "account"
  },
  {
    "id": "ZK-09-03",
    "category": "Privacy and accounts",
    "title": "Safe account deletion",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "account"
  },
  {
    "id": "ZK-09-04",
    "category": "Privacy and accounts",
    "title": "Private study notebook",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "notebook"
  },
  {
    "id": "ZK-09-05",
    "category": "Privacy and accounts",
    "title": "Private reflection journaling",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "daily-deen"
  },
  {
    "id": "ZK-09-06",
    "category": "Privacy and accounts",
    "title": "Child and teen safeguarding",
    "detail": "Avoid collecting unnecessary minor details or sharing private notes.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-09-07",
    "category": "Privacy and accounts",
    "title": "Answer-review workflow",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "source-review"
  },
  {
    "id": "ZK-09-08",
    "category": "Privacy and accounts",
    "title": "Private data export",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "notebook"
  },
  {
    "id": "ZK-09-09",
    "category": "Privacy and accounts",
    "title": "Optional device-only study saving",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-09-10",
    "category": "Privacy and accounts",
    "title": "Account recovery security",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "account"
  },
  {
    "id": "ZK-10-01",
    "category": "Roadmap and QA",
    "title": "Official timetable parser",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-10-02",
    "category": "Roadmap and QA",
    "title": "Approved announcements integration",
    "detail": "Source owner and freshness check required.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-10-03",
    "category": "Roadmap and QA",
    "title": "Real live AI provider",
    "detail": "Secure server-side configuration; no default paid calls.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-10-04",
    "category": "Roadmap and QA",
    "title": "Opt-in voice input",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "proposed",
    "status": "planned"
  },
  {
    "id": "ZK-10-05",
    "category": "Roadmap and QA",
    "title": "Teacher-led recitation workflow",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "proposed",
    "status": "planned"
  },
  {
    "id": "ZK-10-06",
    "category": "Roadmap and QA",
    "title": "Closed-app push reminders",
    "detail": "Requires secure web push deployment and user permission.",
    "origin": "recovered",
    "status": "planned"
  },
  {
    "id": "ZK-10-07",
    "category": "Roadmap and QA",
    "title": "Cross-device progress syncing",
    "detail": "User identity ownership and RLS required.",
    "origin": "proposed",
    "status": "planned"
  },
  {
    "id": "ZK-10-08",
    "category": "Roadmap and QA",
    "title": "Citation safety test suite",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "source-review"
  },
  {
    "id": "ZK-10-09",
    "category": "Roadmap and QA",
    "title": "Secure staging checks",
    "detail": "Track, verify, and develop this requested part of Zakaria AI without making an unsupported completion claim.",
    "origin": "recovered",
    "status": "linked-page",
    "route": "how-it-works"
  },
  {
    "id": "ZK-10-10",
    "category": "Roadmap and QA",
    "title": "Feature-preservation regression gate",
    "detail": "Block accidental removal of existing features and safety checks.",
    "origin": "recovered",
    "status": "planned"
  }
];
export const VISION_CATEGORIES: readonly string[] = ["Original pages","AI conversations","Sources and worship","Student courses","Zakaria education","Zakaria Masjid","Community and outreach","Daily practice","Privacy and accounts","Roadmap and QA"];
export function filterVision(query: string, category = "all"): VisionFeature[] {
 const needle = query.trim().toLocaleLowerCase("en-GB");
 return ORIGINAL_VISION_100.filter(x => (category === "all" || x.category === category) && (!needle || `${x.title} ${x.detail} ${x.category}`.toLocaleLowerCase("en-GB").includes(needle)));
}
export function visionCounts() { return { total: ORIGINAL_VISION_100.length, linked: ORIGINAL_VISION_100.filter(x => x.status === "linked-page").length, external: ORIGINAL_VISION_100.filter(x => x.status === "official-source").length, planned: ORIGINAL_VISION_100.filter(x => x.status === "planned").length }; }
