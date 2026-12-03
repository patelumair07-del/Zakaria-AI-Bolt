import { describe, expect, it } from "vitest";
import { isChatAudienceOverride, resolveChatAudienceCategory } from "./audience-preference";

describe("chat audience preference", () => {
  it("uses the account's broad age category unless the chat preference overrides it", () => {
    expect(resolveChatAudienceCategory("teens", null)).toBe("teens");
    expect(resolveChatAudienceCategory(null, null)).toBeNull();
    expect(resolveChatAudienceCategory("teens", "adults")).toBe("adults");
  });

  it("allows an explicit general-answer override without changing the account profile", () => {
    expect(resolveChatAudienceCategory("elderly", "general")).toBeNull();
    expect(resolveChatAudienceCategory(null, "general")).toBeNull();
  });

  it("accepts only the six supported broad audience categories and explicit reset values", () => {
    for (const category of ["kids", "teens", "youth", "adults", "middle-aged", "elderly", "general", null]) {
      expect(isChatAudienceOverride(category)).toBe(true);
    }
    for (const invalid of ["13", "12 years old", "children", "unknown", "__proto__", 12, undefined]) {
      expect(isChatAudienceOverride(invalid)).toBe(false);
    }
  });
});
