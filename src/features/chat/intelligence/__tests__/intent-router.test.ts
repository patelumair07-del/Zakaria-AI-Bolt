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
  it("recognises Urdu and Arabic-script worship and Tabligh prompts", () => {
    expect(suggestStudyIntent("نماز کیسے پڑھوں؟").intent).toBe("worship_practice");
    expect(suggestStudyIntent("وضو کا طریقہ بتائیں").intent).toBe("worship_practice");
    expect(suggestStudyIntent("تبلیغ کیا ہے؟").intent).toBe("tabligh_dawah");
    expect(suggestStudyIntent("دعوت و تبلیغ").intent).toBe("tabligh_dawah");
  });
  it("recognises Urdu and Arabic Qur'an, Hadith, education and Masjid prompts", () => {
    expect(suggestStudyIntent("قرآن کے بارے میں بتائیں").intent).toBe("quran_source");
    expect(suggestStudyIntent("حدیث کی وضاحت کریں").intent).toBe("hadith_source");
    expect(suggestStudyIntent("مدرسہ میں داخلہ").intent).toBe("education_information");
    expect(suggestStudyIntent("نکاح کا طریقہ").intent).toBe("masjid_services");
  });
});
