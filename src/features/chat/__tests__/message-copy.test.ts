import { describe, expect, it } from "vitest";
import { formatChatMessageForCopy } from "../message-copy";

describe("chat answer copy formatting", () => {
  it("copies plain answer text without altering it", () => {
    expect(formatChatMessageForCopy({content:"  An answer.  "})).toBe("An answer.");
  });
  it("includes displayed source details with the copied answer", () => {
    expect(formatChatMessageForCopy({content:"Answer",source:{reference:"2:255",translation:"English",sourceUrl:"javascript:alert(1)"}}, "https://example.org/2/255")).toBe("Answer\n\nReference: 2:255\nEnglish translation\nhttps://example.org/2/255");
  });
  it("does not copy an unsafe citation URL when validation fails", () => {\n    expect(formatChatMessageForCopy({content:"Answer",source:{reference:"2:255",translation:"English",sourceUrl:"javascript:alert(1)"}}, null)).toBe("Answer\\n\\nReference: 2:255\\nEnglish translation");\n  });\n  it("does not emit a source-only clipboard payload for an empty answer", () => {
    expect(formatChatMessageForCopy({content:"  ",source:{reference:"2:255",translation:"English",sourceUrl:"https://example.org"}})).toBe("");
  });
});
