import { describe, expect, it } from "vitest";
import { detectLanguageHint } from "../language-profile";

describe("language script hints", () => {
  it("recognises English and mixed script", () => {
    expect(detectLanguageHint("Please explain this").hint).toBe("english");
    expect(detectLanguageHint("السلام عليكم hello").hint).toBe("mixed");
  });
  it("does not overstate language certainty", () => {
    expect(detectLanguageHint("مرحبا").confidence).toBe("medium");
    expect(detectLanguageHint("")).toMatchObject({ hint: "unknown", confidence: "low" });
  });
});
