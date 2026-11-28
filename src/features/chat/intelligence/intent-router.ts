/**
 * RC101 deterministic intent hints.
 * This is a transparent keyword router, not a language model or religious authority.
 * Source-sensitive requests are always flagged for reviewed-source handling.
 */
export type StudyIntent =
  | "quran_source" | "hadith_source" | "hifz_practice" | "arabic_vocabulary"
  | "quiz" | "revision" | "explain" | "compare" | "community_information" | "general";
export type IntentConfidence = "high" | "medium" | "low";
export interface IntentSuggestion {
  intent: StudyIntent;
  confidence: IntentConfidence;
  requiresReviewedSources: boolean;
  reason: string;
}
const rules: Array<{ intent: StudyIntent; terms: string[]; source?: boolean; reason: string }> = [
  { intent: "quran_source", terms: ["quran", "qur'an", "quranic", "surah", "ayah", "verse"], source: true, reason: "Qur'an reference language detected." },
  { intent: "hadith_source", terms: ["hadith", "hadeeth", "sunnah narration", "isnad", "chain of narration"], source: true, reason: "Hadith or narration language detected." },
  { intent: "hifz_practice", terms: ["hifz", "sabqi", "manzil", "memorise", "memorize", "memorisation", "memorization", "revision cycle"], reason: "Memorisation or revision terminology detected." },
  { intent: "arabic_vocabulary", terms: ["arabic word", "arabic vocabulary", "translate this", "meaning of this word", "root letters", "sarf", "nahw"], reason: "Arabic vocabulary or language-study terminology detected." },
  { intent: "quiz", terms: ["quiz me", "test me", "ask me questions", "flashcards"], reason: "A quiz or recall activity was requested." },
  { intent: "revision", terms: ["help me revise", "revision plan", "revise", "recap", "active recall"], reason: "Revision or recap language detected." },
  { intent: "compare", terms: ["compare", "difference between", "versus", "vs"], reason: "A comparison was requested." },
  { intent: "explain", terms: ["explain", "teach me", "step by step", "what does it mean"], reason: "An explanation was requested." },
  { intent: "community_information", terms: ["zakaria masjid", "masjid timetable", "jamaat time", "madrasah", "education centre"], source: true, reason: "Local institutional information requested; only reviewed official sources may answer it." },
];
function containsTerm(text: string, term: string): boolean {
  const words = " " + text.replace(/[^a-z0-9]+/g, " ") + " ";
  const phrase = " " + term.replace(/[^a-z0-9]+/g, " ") + " ";
  return words.includes(phrase);
}
export function suggestStudyIntent(input: string): IntentSuggestion {
  const text = input.normalize("NFKC").toLocaleLowerCase("en-GB").replace(/\s+/g, " ").trim();
  if (!text) return { intent: "general", confidence: "low", requiresReviewedSources: false, reason: "No message was supplied." };
  const match = rules.find(rule => rule.terms.some(term => containsTerm(text, term)));
  if (!match) return { intent: "general", confidence: "low", requiresReviewedSources: false, reason: "No specific study task was recognised; keep the user's wording intact." };
  const hits = match.terms.filter(term => containsTerm(text, term)).length;
  const firstTerm = match.terms.find(term => containsTerm(text, term)) ?? "";
  return {
    intent: match.intent,
    confidence: hits > 1 || text.startsWith(firstTerm) ? "high" : "medium",
    requiresReviewedSources: Boolean(match.source),
    reason: match.reason,
  };
}
