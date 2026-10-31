import { getSurahMeta } from "../zakaria-ai/quran/surahs.ts";

export interface SurahPracticeQuestion {
  surahNumber: number;
  prompt: string;
  choices: { number: number; label: string }[];
  correctNumber: number;
  explanation: string;
}

/** Source-bound factual recall. No AI-generated scripture, meanings or rulings. */
export function makeSurahPracticeQuestion(index: number, seed = 0): SurahPracticeQuestion | null {
  if (!Number.isInteger(index) || index < 0 || index > 10_000 ||
      !Number.isInteger(seed) || seed < 0 || seed > 10_000) return null;
  const surahNumber = ((seed + index * 37) % 114) + 1;
  const current = getSurahMeta(surahNumber);
  if (!current) return null;
  const candidates = [surahNumber, ...[19, 41, 67].map((offset) => ((surahNumber - 1 + offset) % 114) + 1)];
  const shift = index % 4;
  const choices = candidates.slice(shift).concat(candidates.slice(0, shift)).map((number) => ({
    number,
    label: getSurahMeta(number)?.englishName ?? "",
  }));
  return {
    surahNumber,
    prompt: `Which surah is number ${surahNumber} in the Qur'an?`,
    choices,
    correctNumber: surahNumber,
    explanation: `Surah ${surahNumber} is ${current.englishName} (${current.name}). Standard Hafs numbering lists ${current.numberOfAyahs} ayahs. This is metadata practice, not a quotation or tafsir.`,
  };
}
