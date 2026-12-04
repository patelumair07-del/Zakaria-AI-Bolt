import type { AgeCategory } from "../daily-deen/age-groups";

/** "general" explicitly overrides a saved profile preference for this chat session. */
export type ChatAudienceOverride = AgeCategory | "general" | null;

export function resolveChatAudienceCategory(
  profileCategory: AgeCategory | null,
  override: ChatAudienceOverride,
): AgeCategory | null {
  if (override === "general") return null;
  return override ?? profileCategory;
}

export function isChatAudienceOverride(value: unknown): value is ChatAudienceOverride {
  return value === null || value === "general" ||
    value === "kids" || value === "teens" || value === "youth" ||
    value === "adults" || value === "middle-aged" || value === "elderly";
}
