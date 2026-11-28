import { describe, expect, it } from "vitest";
import { suggestStudyIntent } from "../intent-router";

describe("deterministic study intent suggestions", () => {
  it("routes source-sensitive requests to reviewed-source handling", () => {
    expect(suggestStudyIntent("Can you find a Qur'an verse about patience?").requiresReviewedSources).toBe(true);
    expect(suggestStudyIntent("What is the Zakaria Masjid Jamaat time?").intent).toBe("community_information");
  });
  it("recognises study tasks without claiming model intelligence", () => {
    expect(suggestStudyIntent("Quiz me on my notes").intent).toBe("quiz");
    expect(suggestStudyIntent("Help me revise my Hifz").intent).toBe("hifz_practice");
    expect(suggestStudyIntent("")).toMatchObject({ intent: "general", confidence: "low" });
  });
});
