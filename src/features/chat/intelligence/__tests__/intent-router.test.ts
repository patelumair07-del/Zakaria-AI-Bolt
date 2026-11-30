import { describe, expect, it } from "vitest";
import { suggestStudyIntent } from "../intent-router";

describe("deterministic study intent suggestions", () => {
  it("routes source-sensitive requests to reviewed-source handling", () => {
    expect(suggestStudyIntent("Can you find a Qur'an verse about patience?").requiresReviewedSources).toBe(true);
    expect(suggestStudyIntent("What is the Zakaria Masjid Jamaat time?").intent).toBe("community_information");
  });
  it("does not mistake words containing verse for Qur'an requests", () => {
    expect(suggestStudyIntent("Tell me about the universe").intent).toBe("general");
  });
  it("recognises study tasks without claiming model intelligence", () => {
    expect(suggestStudyIntent("Quiz me on my notes").intent).toBe("quiz");
    expect(suggestStudyIntent("Help me revise my Hifz").intent).toBe("hifz_practice");
    expect(suggestStudyIntent("").confidence).toBe("low");
  });
  it("recognises worship questions without presenting the hint as a ruling", () => {
    const result = suggestStudyIntent("Can you explain how to make wudu?");
    expect(result.intent).toBe("worship_practice");
    expect(result.requiresReviewedSources).toBe(true);
  });
  it("recognises Tabligh and Da'wah as one domain among several", () => {
    expect(suggestStudyIntent("What is the purpose of gasht in Tabligh?").intent).toBe("tabligh_dawah");
    expect(suggestStudyIntent("Explain Da'wah").requiresReviewedSources).toBe(true);
  });
  it("recognises Masjid services and education separately", () => {
    expect(suggestStudyIntent("How do I arrange a Nikah?").intent).toBe("masjid_services");
    expect(suggestStudyIntent("Tell me about Rida Girls").intent).toBe("education_information");
  });
  it("recognises community and wellbeing support without inventing local services", () => {
    expect(suggestStudyIntent("Are there youth activities?").intent).toBe("community_support");
    expect(suggestStudyIntent("I need grief support").intent).toBe("wellbeing_support");
  });
});
