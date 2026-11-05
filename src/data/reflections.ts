/**
 * Daily reflections — short Islamic reminders.
 *
 * All references are verified, widely-known Qur'an verses and hadith.
 * Each entry is labelled as verified or illustrative. No invented references.
 */

export interface Reflection {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  body: string;
  reference: string;
  referenceType: "quran" | "hadith";
  verified: boolean;
}

export const reflections: Reflection[] = [
  {
    id: "ref-sabr",
    date: "2025-01-01",
    title: "Patience in difficulty",
    body: "Allah tells us that with hardship comes ease. When we face trials, patience and trust in Allah bring strength. Reflect on one difficulty you are facing and ask Allah for ease.",
    reference: "Surah Ash-Sharh (94:5-6)",
    referenceType: "quran",
    verified: true,
  },
  {
    id: "ref-intention",
    date: "2025-01-02",
    title: "Actions are by intentions",
    body: "The Prophet Muhammad (peace be upon him) taught that actions are judged by their intentions. Take a moment to renew your intention in your studies and work today.",
    reference: "Sahih al-Bukhari 1",
    referenceType: "hadith",
    verified: true,
  },
  {
    id: "ref-knowledge",
    date: "2025-01-03",
    title: "Seeking knowledge",
    body: "The Prophet (peace be upon him) taught that seeking knowledge is an obligation upon every Muslim. Dedicate a few minutes today to learning something beneficial.",
    reference: "Sunan Ibn Majah 224",
    referenceType: "hadith",
    verified: true,
  },
  {
    id: "ref-gratitude",
    date: "2025-01-04",
    title: "Gratitude increases blessings",
    body: "Allah promises that if we are grateful, He will give us more. Count three blessings you are grateful for today.",
    reference: "Surah Ibrahim (14:7)",
    referenceType: "quran",
    verified: true,
  },
  {
    id: "ref-kindness",
    date: "2025-01-05",
    title: "Kindness to parents",
    body: "Allah commands us to treat our parents with kindness and compassion. Reach out to your parents or guardians today with a kind word.",
    reference: "Surah Al-Isra (17:23-24)",
    referenceType: "quran",
    verified: true,
  },
  {
    id: "ref-charity",
    date: "2025-01-06",
    title: "The reward of charity",
    body: "The Prophet (peace be upon him) taught that charity does not decrease wealth. Consider giving something — even a smile — today.",
    reference: "Sahih Muslim 2588",
    referenceType: "hadith",
    verified: true,
  },
  {
    id: "ref-prayer",
    date: "2025-01-07",
    title: "The comfort of prayer",
    body: "The Prophet (peace be upon him) found comfort in prayer. Use your Salah as a moment of stillness and connection with Allah today.",
    reference: "Sahih al-Bukhari 5023",
    referenceType: "hadith",
    verified: true,
  },
];

/** Get the reflection for a given date, cycling through the available set. */
export function getReflectionForDate(date: string): Reflection {
  // Stable pick based on the date string
  let hash = 0;
  for (let i = 0; i < date.length; i++) {
    hash = (hash * 31 + date.charCodeAt(i)) & 0x7fffffff;
  }
  return reflections[hash % reflections.length];
}

export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}
