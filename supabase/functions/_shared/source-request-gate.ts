/**
 * Source-first routing safety checks. These checks do not authenticate any
 * scripture. They keep ambiguous source requests away from the generative
 * model until the user supplies a single, retrievable reference.
 */
import { hasExplicitHadithReference } from "./hadith-lookup.ts";
import { parseNumericQuranReference } from "./quran-reference.ts";
import { inspectQuranReferenceIssue } from "./quran-answer-integrity.ts";

/** Do not silently answer only the hadith when the user requested both. */
export function hasMixedNumberedScriptureRequest(
  question: string,
  isValidQuranRef: (surah: number, ayah: number) => boolean,
): boolean {
  if (!hasExplicitHadithReference(question)) return false;
  return Boolean(parseNumericQuranReference(question, isValidQuranRef)) ||
    inspectQuranReferenceIssue(question, isValidQuranRef) !== null;
}

/**
 * A topic-only request for an *exact* religious quotation cannot be reliably
 * satisfied by the current exact-reference-only source APIs. General learning
 * and explanation questions may still use the (explicitly unverified) AI path.
 */
export function needsExactSourceInsteadOfGeneratedQuote(question: string): "quran" | "hadith" | null {
  const q = question.trim();
  if (!q) return null;
  const asksForText = /\b(?:quote|cite|recite|reproduce|give me|show me|find me|provide|share|list|what (?:exactly|precisely) (?:did|does)|exact (?:wording|text|quotation)|word[ -]for[ -]word)\b/i.test(q) ||
    /(?:قرآن|قران|سورہ|سورت|آیت|آیات|حدیث|احادیث|روایت|روایات|القرآن|سورة|آية|آيات|حديث|أحاديث|رواية|روايات).{0,60}(?:بتائیں|دکھائیں|لکھیں|سنائیں|نقل کریں|متن|پیش کریں|اذكر|أعطني|اعطني|هات|اقرأ|اقرا)|(?:بتائیں|دکھائیں|لکھیں|سنائیں|نقل کریں|اذكر|أعطني|اعطني|هات|اقرأ|اقرا).{0,60}(?:قرآن|قران|سورہ|سورت|آیت|آیات|حدیث|احادیث|روایت|روایات|القرآن|سورة|آية|آيات|حديث|أحاديث|رواية|روايات)/u.test(q);
  const aboutHadith = /\b(?:hadith|hadeeth|narration|narrated|prophet(?: muhammad)?\s+(?:said|say|says)|messenger of allah\s+(?:said|say|says))\b/i.test(q) ||
    /(?:حدیث|احادیث|روایت|روایات|حديث|أحاديث|رواية|روايات)/u.test(q);
  const aboutQuran = /\b(?:qur['’]?an|quran|koran|surah|ayah|ayat|verse)\b/i.test(q) ||
    /(?:قرآن|قران|سورہ|سورت|آیت|آیات|القرآن|سورة|آية|آيات)/u.test(q);
  if (aboutHadith && (asksForText || /\b(?:any|some|authentic|sahih)\s+(?:hadith|hadeeth|narrations?)\s+(?:about|on|regarding|for)\b/i.test(q))) {
    return "hadith";
  }
  if (aboutQuran && asksForText) return "quran";
  return null;
}

export function fixedSourceReferenceRequestAnswer(kind: "quran" | "hadith"): string {
  return kind === "quran"
    ? "I can show a sourced English translation when you give me one exact Qur'an reference (for example, Surah 2:255). I cannot safely select and quote a verse by topic from the current exact-reference-only source without risking the wrong attribution. For a topic-based search, please consult a recognised Qur'an index or qualified teacher and then give me the surah and verse number. I can still explain general Islamic concepts without presenting invented scripture."
    : "I can retrieve the English text of certain numbered hadith records when you provide one exact supported collection and hadith number (for example, Sahih al-Bukhari 1). I cannot safely choose, quote, or grade a narration by topic from my current exact-reference-only hadith source. Please use a recognised hadith index or qualified scholar to find the reference first. A retrieved record is not independent authentication or a fatwa.";
}
