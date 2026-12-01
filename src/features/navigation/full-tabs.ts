/** Public, non-sensitive app navigation metadata. Every tool has its own full page. */
export const TAB_GROUPS = [
  { id: "start", label: "Start", tabs: [
    { id: "home", label: "Home", description: "Find your way around Zakaria AI.", icon: "⌂" },
    { id: "start-here", label: "Start Here", description: "Choose an Islamic-learning route with clear next steps.", icon: "↗" },
    { id: "chat", label: "Ask Zakaria AI", description: "Ask about Islam, community information, study support and volunteering.", icon: "✦" },
    { id: "daily-deen", label: "Daily Reflection", description: "Read a daily Qur’an and Hadith reflection.", icon: "☀" },
  ] },
  { id: "quran", label: "Qur’an & learning", tabs: [
    { id: "quran-references", label: "Qur’an References", description: "Check a numbered surah and ayah and open the original text at a source website.", icon: "▣" },
    { id: "hadith-guide", label: "Hadith Study Guide", description: "Understand the checks needed before repeating a hadith claim.", icon: "◎" },
    { id: "duas", label: "Duas", description: "Explore Qur’anic supplications and their sources.", icon: "♡" },
    { id: "surah", label: "Surah Practice", description: "Practise recognising surah numbers.", icon: "◈" },
    { id: "explore", label: "Explore", description: "Discover guided Islamic-learning topics.", icon: "◇" },
    { id: "learning-goals", label: "Student Study Hub", description: "Hifz, Alimiyyah, Sanatayn, Qur’an and Arabic revision with teacher-aware study tools.", icon: "✓" },
    { id: "activities", label: "Guided Activities", description: "Try 50 reflective learning activities.", icon: "✎" },
    { id: "source-review", label: "Source Checker", description: "Organise source checks before sharing an answer.", icon: "⌕" },
  ] },
  { id: "worship", label: "Worship", tabs: [
    { id: "deen-tools", label: "Deen tools", description: "Dhikr counter, daily intentions and private reflection.", icon: "☼" },
    { id: "salah", label: "Salah Tracker", description: "Keep personal prayer notes on this device.", icon: "◷" },
    { id: "jamaat", label: "Prayer Times", description: "View verified-date masjid timetable data when available.", icon: "▦" },
  ] },
  { id: "community", label: "Community", tabs: [
    { id: "updates", label: "Community", description: "See verified local announcements when available.", icon: "◉" },
    { id: "visitor", label: "Visitor Guide", description: "Prepare for a respectful mosque visit.", icon: "⌂" },
    { id: "scholar", label: "Ask a Scholar", description: "Prepare a question for qualified scholars.", icon: "?" },
  ] },
  { id: "personal", label: "My space", tabs: [
    { id: "journey", label: "Your Journey", description: "Plan private, pressure-free study steps for this session.", icon: "✧" },
    { id: "notebook", label: "Study Notebook", description: "Review private notes from earlier answers.", icon: "▤" },
    { id: "account", label: "My Account", description: "Manage optional account and saved conversations.", icon: "○" },
  ] },
  { id: "about", label: "About", tabs: [
    { id: "how-it-works", label: "How It Works", description: "See how the companion handles questions, sources and uncertainty.", icon: "?" },
    { id: "help", label: "Help & Privacy", description: "Understand privacy, reliable sources and what Zakaria AI can and cannot do.", icon: "ⓘ" },
    { id: "about", label: "About Zakaria AI", description: "Understand the companion’s limits and privacy commitments.", icon: "i" },
  ] },
] as const;

export type NavSection = (typeof TAB_GROUPS)[number]["tabs"][number]["id"];
export const ALL_TABS: ReadonlyArray<{ id: NavSection; label: string; description: string; icon: string }> =
  TAB_GROUPS.reduce<Array<{ id: NavSection; label: string; description: string; icon: string }>>((all, group) => {
    for (const tab of group.tabs) all.push(tab);
    return all;
  }, []);
export function isNavSection(value: string): value is NavSection { return ALL_TABS.some((tab) => tab.id === value); }
export function tabForId(id: NavSection) { return ALL_TABS.find((tab) => tab.id === id)!; }
export function groupForTab(id: NavSection) { return TAB_GROUPS.find((group) => group.tabs.some((tab) => tab.id === id))!; }
/** Namespaced fragments won't accidentally jump to a section anchor. */
export function tabPath(id: NavSection): string { return `#/tab/${id}`; }
export function getTabFromHash(hash: string): NavSection {
  // Accept old public #chat/#explore links as well as new #/tab/chat links.
  // Supabase password-recovery fragments are handled privately by AccountPanel.
  if (/(?:^#|[&#])(?:access_token=|error_code=|error=|type=recovery(?:&|$))/.test(hash)) return "account";
  const value = hash.startsWith("#/tab/") ? hash.slice(6) : hash.slice(1);
  const oldAnchors: Record<string, NavSection> = {
    "daily-dua": "duas", "salah-tracker": "salah", "study-notebook": "notebook",
    "surah-practice": "surah", "your-journey": "journey", "daily-reflection": "daily-deen", "ask-zakaria-ai": "chat", "community": "updates", "start": "start-here", "deen-activity-hub": "activities", "visitor-guide": "visitor",
  };
  return isNavSection(value) ? value : oldAnchors[value] ?? "home";
}
