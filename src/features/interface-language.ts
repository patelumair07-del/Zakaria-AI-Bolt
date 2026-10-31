export type InterfaceLanguage = "en" | "ur";
export const INTERFACE_LANGUAGE_KEY = "zakaria-ai.interface-language";
export function parseInterfaceLanguage(value: unknown): InterfaceLanguage { return value === "ur" ? "ur" : "en"; }
export function getInitialInterfaceLanguage(): InterfaceLanguage {
  try { return parseInterfaceLanguage(window.localStorage.getItem(INTERFACE_LANGUAGE_KEY)); }
  catch { return "en"; }
}
export function saveInterfaceLanguage(language: InterfaceLanguage): void {
  try { window.localStorage.setItem(INTERFACE_LANGUAGE_KEY, language); }
  catch { /* Language selection still works when storage is blocked. */ }
}
