/**
 * RC101 deterministic intent hints.
 * This is a transparent keyword router, not a language model or religious authority.
 * Source-sensitive requests are always flagged for reviewed-source handling.
 */
export type StudyIntent =
  | "quran_source" | "hadith_source" | "islamic_knowledge" | "hifz_practice" | "arabic_vocabulary"
  | "quiz" | "revision" | "explain" | "compare" | "community_information"
  | "worship_practice" | "tabligh_dawah" | "masjid_services"
  | "education_information" | "community_support" | "wellbeing_support" | "general";
export type IntentConfidence = "high" | "medium" | "low";
export interface IntentSuggestion {
  intent: StudyIntent;
  confidence: IntentConfidence;
  requiresReviewedSources: boolean;
  reason: string;
}
const rules: Array<{ intent: StudyIntent; terms: string[]; source?: boolean; reason: string }> = [
  { intent: "quran_source", terms: ["quran", "qur'an", "quranic", "surah", "ayah", "verse", "القرآن", "قرآن", "قران", "قرآني", "سورۃ", "سورة", "آية", "آيات"], source: true, reason: "Qur'an reference language detected." },
  { intent: "hadith_source", terms: ["hadith", "hadeeth", "sunnah narration", "isnad", "chain of narration", "الحديث", "حديث", "حدیث", "احادیث", "احاديث", "سنت"], source: true, reason: "Hadith or narration language detected." },
  { intent: "islamic_knowledge", terms: ["islamic knowledge", "islamic history", "islamic ruling", "religious ruling", "ruling", "fatwa", "fiqh", "aqidah", "aqeeda", "aqeedah", "seerah", "sirah", "prophet muhammad", "five pillars", "pillars of islam", "halal", "haram", "haraam", "permissible in islam", "allowed in islam", "حلال", "حرام", "فقه", "عقيدة", "عقيده", "فتوى", "فتاوى", "السيرة"], source: true, reason: "General Islamic knowledge or ruling language detected; use reviewed material and qualified scholarship." },
  { intent: "hifz_practice", terms: ["hifz", "sabqi", "manzil", "memorise", "memorize", "memorisation", "memorization", "revision cycle", "حفظ", "سبق", "منزل"], reason: "Memorisation or revision terminology detected." },
  { intent: "arabic_vocabulary", terms: ["arabic word", "arabic vocabulary", "translate this", "meaning of this word", "root letters", "sarf", "nahw", "عربی لفظ", "عربی الفاظ", "صرف", "نحو"], reason: "Arabic vocabulary or language-study terminology detected." },
  { intent: "tabligh_dawah", terms: ["tabligh", "tablighi", "da'wah", "dawah", "khurooj", "gasht", "mashwarah", "mashwara", "tabligh taleem", "six points", "تبلیغ", "تبلیغی", "تبلیغی جماعت", "دعوت", "دعوة", "الدعوة", "گشت", "خروج"], source: true, reason: "Tabligh or Da'wah topic detected; use reviewed material for factual or practice-specific claims." },
  { intent: "worship_practice", terms: ["salah", "salat", "namaz", "how to pray", "how to perform salah", "method of salah", "method of prayer", "wudu", "wudhu", "ghusl", "dua", "du'a", "dhikr", "zikr", "fasting", "sawm", "zakat", "sadaqah", "hajj", "umrah", "tahajjud", "taraweeh", "نماز", "صلوۃ", "صلاة", "وضو", "وضوء", "غسل", "دعا", "دعاء", "ذکر", "روزہ", "روزه", "زکات", "زكاة", "حج", "عمرہ", "عمرة", "تہجد", "تراویح"], source: true, reason: "Worship or devotional-practice topic detected; do not present this hint as a ruling." },
  { intent: "masjid_services", terms: ["shahada", "nikah", "janazah", "janaza", "funeral service", "masjid contact", "mosque contact", "visitor information", "شہادت", "شہادہ", "نکاح", "جنازہ", "جنازة", "مسجد سے رابطہ", "مسجد کا رابطہ", "زائرین کی معلومات"], source: true, reason: "Masjid service information requested; only verified local information should be used." },
  { intent: "education_information", terms: ["madrasah", "madrasa", "rida boys", "rida girls", "rida early years", "education centre", "education center", "alimiyyah", "sanatayn", "nazirah", "naazirah", "tajweed class", "admissions", "school term", "nursery", "مدرسہ", "مدرسة", "رضا بوائز", "رضا گرلز", "عالمیہ", "عالمية", "ثنائین", "ناظرہ", "ناظرة", "تجوید", "تجويد", "داخلہ", "داخلے", "نرسری"], source: true, reason: "Islamic education or institutional information detected; verify local details before answering." },
  { intent: "community_support", terms: ["volunteer", "charity", "food support", "welfare support", "youth activity", "youth activities", "family support", "community event", "community activities", "women's class", "ladies class", "رضاکار", "خیرات", "فلاحی مدد", "نوجوانوں کی سرگرمیاں", "خاندانی مدد", "خواتین کی کلاس", "سماجی خدمت"], source: true, reason: "Community support or activity information requested; verify local availability." },
  { intent: "wellbeing_support", terms: ["wellbeing", "well-being", "counselling", "counseling", "grief support", "family advice", "stress support", "ذہنی صحت", "مشاورت", "غم کا سہارا", "خاندانی مشورہ", "پریشانی"], source: true, reason: "Wellbeing support information detected; do not invent local services or substitute for qualified support." },
  { intent: "community_information", terms: ["zakaria masjid", "masjid timetable", "jamaat time", "jamaat timetable", "prayer timetable", "prayer times", "prayer time", "salah timetable", "iqamah time", "iqama time", "madrasah contact", "education centre contact", "زکریا مسجد", "مسجد کا وقت", "جماعت کا وقت", "نماز کا وقت", "مدرسہ کا رابطہ"], source: true, reason: "Local institutional information requested; only reviewed official sources may answer it." },
  { intent: "quiz", terms: ["quiz me", "test me", "ask me questions", "flashcards"], reason: "A quiz or recall activity was requested." },
  { intent: "revision", terms: ["help me revise", "revision plan", "revise", "recap", "active recall"], reason: "A revision or recap was requested." },
  { intent: "compare", terms: ["compare", "difference between", "versus", "vs"], reason: "A comparison was requested." },
  { intent: "explain", terms: ["explain", "teach me", "step by step", "what does it mean"], reason: "An explanation was requested." },
];
function normalizeSearchText(value: string): string {
  return value.normalize("NFKC")
    .toLocaleLowerCase("en-GB")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ى/gu, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function containsTerm(text: string, term: string): boolean {
  const words = " " + normalizeSearchText(text) + " ";
  const phrase = " " + normalizeSearchText(term) + " ";
  return words.includes(phrase);
}
export function suggestStudyIntent(input: string): IntentSuggestion {
  const text = normalizeSearchText(input);
  if (!text) return { intent: "general", confidence: "low", requiresReviewedSources: false, reason: "No message was supplied." };
  const matches = rules.filter(rule => rule.terms.some(term => containsTerm(text, term)));
  const match = matches.find(rule => rule.source) ?? matches[0];
  if (!match) return { intent: "general", confidence: "low", requiresReviewedSources: false, reason: "No specific study task was recognised; keep the user's wording intact." };
  const hits = match.terms.filter(term => containsTerm(text, term)).length;
  const firstTerm = match.terms.find(term => containsTerm(text, term)) ?? "";
  return {
    intent: match.intent,
    confidence: hits > 1 || text.startsWith(normalizeSearchText(firstTerm)) ? "high" : "medium",
    requiresReviewedSources: Boolean(match.source),
    reason: match.reason,
  };
}
