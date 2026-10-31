import { isValidQuranVerse } from '../../zakaria-ai/quran/reference-boundary.ts';
/** Only reference metadata is checked locally; text is NEVER invented or embedded. */
export function validateReferenceInput(surahRaw: string, ayahRaw: string): { ok: true; surah: number; ayah: number; url: string } | { ok: false; message: string } {
  if (!/^[0-9]{1,3}$/.test(surahRaw.trim()) || !/^[0-9]{1,3}$/.test(ayahRaw.trim())) {
    return { ok: false, message: 'Enter a numeric surah and ayah (for example, 2 and 255).' };
  }
  const surah = Number(surahRaw.trim()), ayah = Number(ayahRaw.trim());
  if (!isValidQuranVerse(surah, ayah)) {
    return { ok: false, message: 'That reference is outside the known surah or ayah range. Check the numbers.' };
  }
  return { ok: true, surah, ayah, url: `https://quran.com/${surah}/${ayah}` };
}
