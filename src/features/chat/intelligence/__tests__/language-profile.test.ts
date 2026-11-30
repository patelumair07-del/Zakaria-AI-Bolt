import { describe, expect, it } from "vitest";
import { detectLanguageHint } from "../language-profile";

describe("language script hints", () => {
  it("recognises English and mixed script", () => {
    expect(detectLanguageHint("Please explain this").hint).toBe("english");
    expect(detectLanguageHint("السلام عليكم hello").hint).toBe("mixed");
  });
  it("does not claim Arabic language when the shared script is ambiguous", () => {
    expect(detectLanguageHint("مرحبا")).toMatchObject({ hint: "arabic-script", confidence: "low" });
    expect(detectLanguageHint("دعوت و تبلیغ")).toMatchObject({ hint: "arabic-script", confidence: "low" });
  });
  it("recognises distinctive Urdu letters without claiming translation", () => {
    expect(detectLanguageHint("نماز کیسے پڑھوں؟")).toMatchObject({ hint: "urdu", confidence: "medium" });
  });
  it("does not overstate empty input", () => {
    expect(detectLanguageHint("")).toMatchObject({ hint: "unknown", confidence: "low" });
  });
});
