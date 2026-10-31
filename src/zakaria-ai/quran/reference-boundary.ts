import { getSurahMeta } from "./surahs.ts";

/** Pure numeric Qur'an verse boundary gate, shared by lookup and citations. */
export function isValidQuranVerse(surah: number, ayah: number): boolean {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1) return false;
  const meta = getSurahMeta(surah);
  return meta !== undefined && ayah <= meta.numberOfAyahs;
}
