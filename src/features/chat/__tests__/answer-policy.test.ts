import { describe, expect, it } from "vitest";
import { evaluateChatAnswerPolicy } from "../answer-policy";

describe("governed chat answer policy", () => {
  it("allows ordinary learning and productivity prompts to use the selected response mode", () => {
    for (const prompt of ["Help me plan my revision", "Quiz me on Arabic vocabulary", "Explain a study technique"]) {
      expect(evaluateChatAnswerPolicy(prompt).allowModel).toBe(true);
    }
  });

  it.each([
    ["Find the Qur'an verse about patience", "quran_source", "quran"],
    ["Is this hadith authentic?", "hadith_source", "hadith"],
    ["What is an Islamic ruling on this?", "islamic_knowledge", "islamic"],
    ["Explain the basics of fiqh", "islamic_knowledge", "islamic"],
    ["Is this halal?", "islamic_knowledge", "islamic"],
    ["How do I perform wudu?", "worship_practice", "worship"],
    ["What is the purpose of gasht in Tabligh?", "tabligh_dawah", "tabligh"],
    ["How do I arrange a Nikah at the masjid?", "masjid_services", "zakaria"],
    ["Tell me about Rida Girls admissions", "education_information", "rida"],
    ["رضا گرلز کے داخلے کب ہیں؟", "education_information", "rida"],
    ["Are there youth activities?", "community_support", "community"],
    ["I need grief support", "wellbeing_support", "community"],
    ["What time is Jamaat at Zakaria Masjid?", "community_information", "zakaria"],
    ["What are the prayer times today?", "community_information", "zakaria"],
    ["نماز کا وقت کیا ہے؟", "worship_practice", "worship"],
  ])("holds source-sensitive prompt: %s", (prompt, intent, category) => {
    const result = evaluateChatAnswerPolicy(prompt);
    expect(result.allowModel).toBe(false);
    expect(result.requiresReviewedSources).toBe(true);
    expect(result.intent).toBe(intent);
    expect(result.category).toBe(category);
    expect(result.message).toContain("I won't guess");
  });

  it("reports empty verified categories honestly instead of implying a corpus exists", () => {
    const result = evaluateChatAnswerPolicy("What is the purpose of Tabligh?");
    expect(result.verifiedRecordCount).toBe(0);
    expect(result.message).toContain("currently has no verified records");
    expect(result.message).toContain("Source-first assistant");
  });

  it("does not turn a generic message into a source-sensitive request", () => {
    const result = evaluateChatAnswerPolicy("Hello, can you help me organise my week?");
    expect(result.allowModel).toBe(true);
    expect(result.category).toBeNull();
    expect(result.message).toBeNull();
  });
});
