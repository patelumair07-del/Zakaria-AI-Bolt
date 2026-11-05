import type { NavSection } from "../navigation/full-tabs";

/** Pure, consent-free suggestion logic. This is site navigation, not student
 * profiling, religious assessment, account status or course enrolment. */
export const VISITOR_ROLES = [
  { id: "new", label: "I'm exploring Islamic learning" },
  { id: "student", label: "I'm a student" },
  { id: "parent", label: "I'm a parent or carer" },
  { id: "visitor", label: "I'm visiting the masjid" },
  { id: "community", label: "I'm interested in the community" },
] as const;
export const VISITOR_GOALS = [
  { id: "learn", label: "Start learning something" },
  { id: "sources", label: "Check a Qur'an or Hadith source" },
  { id: "local", label: "Find community and school information" },
  { id: "organise", label: "Organise my personal study" },
] as const;
export type VisitorRole = (typeof VISITOR_ROLES)[number]["id"];
export type VisitorGoal = (typeof VISITOR_GOALS)[number]["id"];

type Recommendation = {
  page: NavSection;
  label: string;
  description: string;
};
const LINKS: Readonly<Record<string, Recommendation>> = {
  explore: { page: "explore", label: "Explore learning", description: "Browse Islamic topics and study tools." },
  daily: { page: "daily-deen", label: "Daily Reflection", description: "Begin with a short private reflection." },
  chat: { page: "chat", label: "Ask Zakaria AI", description: "Prepare a general learning question, avoiding private details." },
  hub: { page: "learning-goals", label: "Student Study Hub", description: "Hifz, Alimiyyah, Sanatayn and foundational study." },
  notes: { page: "notebook", label: "Private Study Notebook", description: "Review saved answers and mark what needs checking." },
  plan: { page: "journey", label: "Study Planner", description: "Set small, pressure-free steps for this session." },
  source: { page: "quran-references", label: "Qur'an References", description: "Check a numbered ayah against its source." },
  hadith: { page: "hadith-guide", label: "Hadith Study Guide", description: "Learn how to investigate Hadith references." },
  review: { page: "source-review", label: "Source Checker", description: "Prepare evidence for human source review." },
  updates: { page: "updates", label: "Community & Rida Directory", description: "Find schools, nursery and masjid official-source links." },
  visitor: { page: "visitor", label: "Visitor Guide", description: "Prepare for a respectful visit without guessing facilities." },
  jamaat: { page: "jamaat", label: "Prayer Timetable", description: "Consult a dated official source when one is available." },
  scholar: { page: "scholar", label: "Ask a Scholar", description: "Prepare a question for a qualified person." },
};
const ROLE_FALLBACK: Record<VisitorRole, string[]> = {
  new: ["explore", "daily", "chat", "source"],
  student: ["hub", "plan", "notes", "source"],
  parent: ["updates", "visitor", "explore", "hub"],
  visitor: ["visitor", "jamaat", "updates", "explore"],
  community: ["updates", "visitor", "scholar", "explore"],
};
const GOAL_FIRST: Record<VisitorGoal, string[]> = {
  learn: ["explore", "daily", "hub"],
  sources: ["source", "hadith", "review"],
  local: ["updates", "visitor", "jamaat"],
  organise: ["plan", "notes", "hub"],
};
const DISCLAIMER =
  "Suggestions stay in this browser session, are not saved, and do not imply an official Zakaria Masjid service or verified course availability.";

export function guidedStartRecommendations(role: VisitorRole, goal: VisitorGoal): {
  title: string;
  recommendations: Recommendation[];
  note: string;
} {
  if (!VISITOR_ROLES.some(item => item.id === role) || !VISITOR_GOALS.some(item => item.id === goal)) {
    throw new Error("Unsupported role or goal");
  }
  const keys = [
    GOAL_FIRST[goal][0],
    ROLE_FALLBACK[role][0],
    GOAL_FIRST[goal][1],
    ROLE_FALLBACK[role][1],
    GOAL_FIRST[goal][2],
    ...ROLE_FALLBACK[role],
  ];
  const unique = keys.filter((item, i) => keys.indexOf(item) === i).slice(0, 3);
  return {
    title: goal === "local" ? "Start with source-led community information"
      : goal === "sources" ? "Start with a source you can verify"
      : goal === "organise" ? "Start with a small, private study plan"
      : "Start with a learning path that fits your interest",
    recommendations: unique.map(key => LINKS[key]),
    note: DISCLAIMER,
  };
}
