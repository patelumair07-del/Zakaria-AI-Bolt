import { isValidRef } from "../../zakaria-ai/quran/parse";
import type { ChatSourceMeta } from "./types";

export type ChatConnectionStatus = "unverified" | "live" | "demo" | "unavailable" | "guarded";
export const CONNECTION_LABELS: Record<ChatConnectionStatus, string> = {
  unverified: "AI connection unverified — responses may be unavailable or demo-only.",
  live: "A live AI response was received. Verify religious claims with trustworthy sources.",
  demo: "Prototype responses only — no verified live AI response.",
  unavailable: "AI service unavailable — no live answer was returned.",
  guarded: "Source-sensitive question held back — no ungrounded AI answer was generated.",
};
/**
 * A link shape check, NOT independent verification of a verse's text, translation or meaning.
 * Allow only a numbered verse reference at the canonical HTTPS Quran.com origin.
 */
export function safeQuranCitationUrl(source: ChatSourceMeta | null | undefined): string | null {
  if (!source || typeof source.reference !== "string" ||
      typeof source.translation !== "string" || typeof source.sourceUrl !== "string" ||
      source.reference.length > 160 || source.translation.length > 100 || source.sourceUrl.length > 250) return null;
  const ref = source.reference.match(/(?:^|\D)(\d{1,3}):(\d{1,3})(?!\d)/);
  if (!ref) return null;
  const surah=Number(ref[1]), ayah=Number(ref[2]);
  if (!isValidRef(surah,ayah)) return null;
  try {
    const url=new URL(source.sourceUrl);
    if (url.protocol!=="https:" || url.hostname!=="quran.com" ||
        url.username || url.password || url.port || url.search || url.hash ||
        url.pathname!=="/"+surah+":"+ayah) return null;
    return url.href;
  } catch { return null }
}
