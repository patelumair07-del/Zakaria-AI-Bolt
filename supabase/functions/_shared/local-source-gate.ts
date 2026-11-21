/**
 * Fail closed on explicit Zakaria/local schedule requests when the live source
 * returned a validation failure. Do not hand that query to a generative model
 * which might invent a plausible timetable or community announcement.
 * General Islamic learning questions are not blocked by this narrow gate.
 */
import { classifyLiveZakariaQuery } from "./official-live-data.ts";

export function fixedUnverifiedLocalAnswer(question: string, liveContext: string): string | null {
  if (!liveContext.startsWith('LIVE OFFICIAL SOURCE CHECK:')) return null;
  const q = question.toLowerCase();
  // Use the same routing decision as the official retrieval path, so a
  // dynamic local question cannot slip into generation after retrieval fails.
  const liveIntent = classifyLiveZakariaQuery(question);
  const timeLanguage = /\b(?:prayer times?|salah times?|salaat times?|namaz times?|jamaat|jama'ah|iqamah|iqama|timings?|timetable|schedule|what time|when is|when does|when are|starts? at|begins? at)\b/i;
  const prayer = /\b(?:fajr|fajar|sunrise|zuhr|dhuhr|asr|maghrib|isha|jumu'?ah|jummah|prayer|salah|salaat|namaz)\b/i;
  // Urdu uses a different word-boundary convention from JavaScript's ASCII \b.
  // Match entire Urdu words/phrases narrowly, rather than blocking every use
  // of نماز or فجر (which would break general Islamic learning questions).
  const urduTime = /(?:وقت|اوقات|کب|ٹائم|ٹائمنگ|جماعت)/u;
  const urduPrayer = /(?:فجر|ظہر|عصر|مغرب|عشاء|عشا|جمعہ|نماز|نمازوں)/u;
  const romanTime = /\b(?:waqt|wakt|kab|jamaat|namaz timing|salah timing)\b/i;
  const romanPrayer = /\b(?:fajr|fajar|zuhr|dhuhr|asr|maghrib|isha|jumma|jummah|namaz|salah)\b/i;
  const urduLocalPrayerTimetable = /(?:زکریا|مسجد|ڈیوزبری)/u.test(q) && /(?:جماعت|نماز|اوقات|ٹائمنگ|نمازوں)/u.test(q) && urduTime.test(q);
  const explicitLocalTime = urduLocalPrayerTimetable || (prayer.test(q) && timeLanguage.test(q)) ||
    (urduPrayer.test(q) && urduTime.test(q)) ||
    (romanPrayer.test(q) && romanTime.test(q)) ||
    /\b(?:zakaria|masjid|mosque)\b.*\b(?:timetable|timings?|prayer times?|salah times?)\b/i.test(q);
  // Distinguish a question about *how prayer times work* from a request for
  // current Zakaria times. The former is a legitimate Deen lesson, even while
  // the mosque's current timetable is unavailable.
  const asksGeneralExplanation =
    !/(?:zakaria|masjid|mosque|dewsbury|today|tonight|tomorrow|this week|this friday)/i.test(q) &&
    !/(?:زکریا|مسجد|ڈیوزبری|آج|کل)/u.test(q) &&
    (/^\s*(?:why (?:are|do|does|is)|how (?:are|do|does|is|to)|explain (?:how|why)|what determines|what causes)\b/i.test(q) ||
      /(?:کیوں|کیسے|کس طرح|طریقہ)/u.test(q));
  if (liveIntent === "prayer" || (explicitLocalTime && !asksGeneralExplanation)) {
    const isUrduScript = /[\u0600-\u06ff]/u.test(question);
    if (isUrduScript) {
      return 'میں اس وقت زکریا مسجد کے نماز یا جمعہ کے اوقات کی تصدیق نہیں کر سکتا کیونکہ آج کے لیے مکمل اور درست تاریخ والا سرکاری ٹائم ٹیبل دستیاب نہیں۔ براہِ کرم https://www.zakaria.org.uk/ یا https://www.zakariamasjid.org.uk/ پر دیکھیں اور مسجد سے تصدیق کریں۔ میں اندازے سے وقت نہیں بتاؤں گا۔';
    }
    return 'I cannot confirm the current or requested Zakaria Masjid prayer or Jumu’ah times from a complete, date-matched official timetable. Please check https://www.zakaria.org.uk/ or https://www.zakariamasjid.org.uk/ and confirm with the mosque. I will not guess or reuse an outdated timetable.';
  }
  const localPlace = /\b(?:zakaria|masjid|mosque|dewsbury)\b/i.test(q) || /(?:زکریا|مسجد|ڈیوزبری)/u.test(q);
  const events = /\b(?:events?|programmes?|programs?|announcements?|cancellations?|lectures?|classes|what'?s on|whats on)\b/i.test(q) ||
    /(?:پروگرام|اعلان|تقریب|اجتماع|درس|بیان|کلاس|ایونٹ|منسوخ)/u.test(q);
  if (liveIntent === "events" || (localPlace && events)) {
    if (/[\u0600-\u06ff]/u.test(question)) {
      return 'میں اس وقت زکریا مسجد کے پروگرام، کلاسز یا اعلانات کی سرکاری ذرائع سے تصدیق نہیں کر سکتا۔ براہِ کرم https://www.zakariamasjid.org.uk/our-events دیکھیں یا مسجد سے رابطہ کریں۔ آن لائن فہرست نہ ملنے کا مطلب یہ نہیں کہ پروگرام منسوخ ہو گیا ہے۔';
    }
    return 'I cannot verify current Zakaria Masjid events, programmes, classes or announcements from the official sources at the moment. Please check https://www.zakariamasjid.org.uk/our-events or contact the mosque directly. A missing online listing does not mean an event has been cancelled or does not exist.';
  }
  return null;
}
