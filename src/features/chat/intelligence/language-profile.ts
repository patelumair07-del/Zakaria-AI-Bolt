/** Script-level language hints only. Script detection must not be presented as translation. */
export type LanguageHint = "arabic-script" | "urdu" | "english" | "mixed" | "unknown";
export interface LanguageProfile { hint: LanguageHint; confidence: "high" | "medium" | "low"; containsArabicScript: boolean; containsLatinScript: boolean; }

const urduClues = /[ٹڈڑںھہےگپچژک]/u;

export function detectLanguageHint(input: string): LanguageProfile {
  const text = input.normalize("NFKC").trim();
  if (!text) return { hint: "unknown", confidence: "low", containsArabicScript: false, containsLatinScript: false };
  const containsArabicScript = /[\u0600-\u06FF\u0750-\u077F]/u.test(text);
  const containsLatinScript = /[A-Za-z]/u.test(text);
  if (containsArabicScript && containsLatinScript) return { hint: "mixed", confidence: "high", containsArabicScript, containsLatinScript };
  if (containsArabicScript && urduClues.test(text)) return { hint: "urdu", confidence: "medium", containsArabicScript, containsLatinScript };
  // Most Arabic and Urdu letters are shared. Without Urdu-specific letters,
  // report the script rather than guessing which language the user is writing.
  if (containsArabicScript) return { hint: "arabic-script", confidence: "low", containsArabicScript, containsLatinScript };
  if (containsLatinScript) return { hint: "english", confidence: "low", containsArabicScript, containsLatinScript };
  return { hint: "unknown", confidence: "low", containsArabicScript, containsLatinScript };
}
