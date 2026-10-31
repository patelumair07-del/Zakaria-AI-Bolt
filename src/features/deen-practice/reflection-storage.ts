/**
 * Browser-only reflection storage policy. Private text is session-only by
 * default; a device-readable copy requires an explicit opt-in. Storage is not
 * encrypted, and a downloaded JSON backup is a separate user action.
 */
export const PRACTICE_REFLECTION_STORAGE_KEY = "zakaria-private-reflection-v1";
export const PRACTICE_REFLECTION_MAX_LENGTH = 1500;
export type ReflectionStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readPreviousReflection(storage: ReflectionStorage | null): string {
  if (!storage) return "";
  try {
    const value: unknown = JSON.parse(storage.getItem(PRACTICE_REFLECTION_STORAGE_KEY) ?? '""');
    return typeof value === "string" && value.length <= PRACTICE_REFLECTION_MAX_LENGTH ? value : "";
  } catch { return ""; }
}

/** Removes historical auto-saved reflections unless user explicitly opts in. */
export function syncReflectionStorage(storage: ReflectionStorage | null, text: string, consent: boolean): boolean {
  if (!storage) return !consent;
  try {
    if (consent) {
      if (typeof text !== "string" || text.length > PRACTICE_REFLECTION_MAX_LENGTH) return false;
      storage.setItem(PRACTICE_REFLECTION_STORAGE_KEY, JSON.stringify(text));
    } else storage.removeItem(PRACTICE_REFLECTION_STORAGE_KEY);
    return true;
  } catch { return false; }
}
