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
export function needsExactSourceInsteadOfGeneratedQuote(question: string): "quran" | "hadith" | "both" | null {
  const q = question.trim();
  if (!q) return null;
  const asksForText = /\b(?:quote|cite|recite|reproduce|give me|show me|find me|provide|share|list|what (?:exactly|precisely) (?:did|does)|exact (?:wording|text|quotation)|word[ -]for[ -]word)\b/i.test(q) ||
    /(?:قرآن|قران|سورہ|سورت|آیت|آیات|حدیث|احادیث|روایت|روایات|القرآن|سورة|آية|آيات|حديث|أحاديث|رواية|روايات).{0,60}(?:بتائیں|دکھائیں|لکھیں|سنائیں|نقل کریں|متن|پیش کریں|اذكر|أعطني|اعطني|هات|اقرأ|اقرا)|(?:بتائیں|دکھائیں|لکھیں|سنائیں|نقل کریں|اذكر|أعطني|اعطني|هات|اقرأ|اقرا).{0,60}(?:قرآن|قران|سورہ|سورت|آیت|آیات|حدیث|احادیث|روایت|روایات|القرآن|سورة|آية|آيات|حديث|أحاديث|رواية|روايات)/u.test(q);
  const aboutHadith = /\b(?:hadith|hadeeth|narration|narrated|prophet(?: muhammad)?\s+(?:said|say|says)|messenger of allah\s+(?:said|say|says))\b/i.test(q) ||
    /(?:حدیث|احادیث|روایت|روایات|حديث|أحاديث|رواية|روايات)/u.test(q);
  const aboutQuran = /\b(?:qur['’]?an|quran|koran|surah|ayah|ayat|verse)\b/i.test(q) ||
    /(?:قرآن|قران|سورہ|سورت|آیت|آیات|القرآن|سورة|آية|آيات)/u.test(q);
  if (aboutHadith && aboutQuran && asksForText) return "both";
  if (aboutHadith && (asksForText || /\b(?:any|some|authentic|sahih)\s+(?:hadith|hadeeth|narrations?)\s+(?:about|on|regarding|for)\b/i.test(q))) {
    return "hadith";
  }
  if (aboutQuran && asksForText) return "quran";
  return null;
}

/** A mixed request must never fall through merely because one source is numbered. */
export function shouldBlockGeneratedSourceRequest(
  kind: "quran" | "hadith" | "both" | null,
  hasNumberedScripture: boolean,
): boolean {
  return kind === "both" || (kind !== null && !hasNumberedScripture);
}

export function fixedSourceReferenceRequestAnswer(kind: "quran" | "hadith" | "both", question = ""): string {
  const hasArabicScript = /[\u0600-\u06ff]/u.test(question);
  const isUrdu = hasArabicScript && /[پچژگٹڈڑںھہ]/u.test(question);
  if (isUrdu) {
    if (kind === "both") return "میں قرآن کی آیت اور حدیث دونوں کا متن موضوع کی بنیاد پر منتخب کرکے نقل نہیں کر سکتا۔ غلط نسبت سے بچنے کے لیے براہِ کرم ہر ماخذ کا الگ، درست حوالہ کسی معتبر قرآن یا حدیث انڈیکس یا اہلِ علم سے معلوم کریں۔ حوالہ ملنے پر میں دستیاب انگریزی ماخذ سے متن دکھا سکتا ہوں؛ یہ فتویٰ یا مستقل تصدیق نہیں ہوگا۔";
    return kind === "quran"
      ? "میں مستند حوالہ ملنے پر قرآن کا انگریزی ترجمہ دکھا سکتا ہوں۔ موضوع کی بنیاد پر آیت منتخب کرکے نقل کرنا محفوظ نہیں، کیونکہ غلط نسبت کا خطرہ ہے۔ براہِ کرم کسی معتبر قرآن انڈیکس یا اہلِ علم سے حوالہ معلوم کریں، پھر سورہ اور آیت نمبر بھیجیں۔"
      : "میں بعض احادیث کا انگریزی متن صرف اس وقت دکھا سکتا ہوں جب آپ مجموعے کا درست نام اور حدیث نمبر دیں۔ موضوع کی بنیاد پر حدیث منتخب کرنا یا اس کی صحت کا درجہ بتانا میرے موجودہ ماخذ سے ممکن نہیں۔ حوالہ کسی معتبر حدیث انڈیکس یا اہلِ علم سے معلوم کریں۔ حاصل شدہ متن بھی مستقل تصدیق یا فتویٰ نہیں ہے۔";
  }
  if (hasArabicScript) {
    if (kind === "both") return "لا أستطيع اختيار نص آية وحديث معاً حسب الموضوع من المصادر الحالية ذات المراجع المحددة فقط. لتجنب نسبة نص غير صحيح، يُرجى الحصول على مرجع مستقل لكل مصدر من فهرس موثوق للقرآن والحديث أو من عالم مؤهل. بعد ذلك يمكنني عرض النص الإنجليزي المتاح؛ وهذا ليس فتوى ولا تصديقاً مستقلاً.";
    return kind === "quran"
      ? "يمكنني عرض ترجمة إنجليزية موثقة عندما تزوّدني بمرجع محدد للقرآن. لا أستطيع اختيار آية واقتباسها حسب الموضوع من المصدر الحالي ذي المراجع المحددة فقط، حتى لا أنسب نصاً على نحو غير صحيح. يُرجى الرجوع إلى فهرس موثوق للقرآن أو إلى معلّم مؤهل، ثم إرسال اسم السورة ورقم الآية."
      : "يمكنني استرجاع النص الإنجليزي لبعض الأحاديث عند تزويدي باسم المجموعة ورقم الحديث المحددين. لا أستطيع اختيار حديث حسب الموضوع أو الحكم على درجته من المصدر الحالي. يُرجى التحقق من المرجع عبر فهرس حديث موثوق أو عالم مؤهل. والنص المسترجع ليس تصديقاً مستقلاً ولا فتوى.";
  }
  if (kind === "both") return "I cannot safely choose and quote both a Qur'an verse and a hadith by topic from the current exact-reference-only sources. To avoid incorrect attribution, please obtain a separate exact reference for each source from recognised Qur'an and hadith indexes or a qualified scholar. Once you have the references, I can show the available sourced English text. Retrieved text is not a fatwa or independent authentication.";
  return kind === "quran"
    ? "I can show a sourced English translation when you give me one exact Qur'an reference (for example, Surah 2:255). I cannot safely select and quote a verse by topic from the current exact-reference-only source without risking the wrong attribution. For a topic-based search, please consult a recognised Qur'an index or qualified teacher and then give me the surah and verse number. I can still explain general Islamic concepts without presenting invented scripture."
    : "I can retrieve the English text of certain numbered hadith records when you provide one exact supported collection and hadith number (for example, Sahih al-Bukhari 1). I cannot safely choose, quote, or grade a narration by topic from my current exact-reference-only hadith source. Please use a recognised hadith index or qualified scholar to find the reference first. A retrieved record is not independent authentication or a fatwa.";
}
