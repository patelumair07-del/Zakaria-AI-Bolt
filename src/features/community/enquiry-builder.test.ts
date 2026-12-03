import { describe, expect, it } from "vitest";
import { COMMUNITY_INSTITUTIONS, COMMUNITY_TOPICS, prepareCommunityEnquiry } from "./enquiry-builder";

describe("non-sending mosque and Rida enquiry builder", () => {
  it("prepares bounded questions for each supported institution/topic pair", () => {
    for (const institution of COMMUNITY_INSTITUTIONS) {
      for (const topic of COMMUNITY_TOPICS) {
        const result = prepareCommunityEnquiry(institution.id,topic.id);
        expect(result.heading).toContain(institution.label);
        expect(result.questions).toHaveLength(3);
        expect(new Set(result.questions).size).toBe(3);
        expect(result.questions[0]).toBe(topic.question);
        expect(result.questions.every(text=>text.includes("?"))).toBe(true);
        expect(result.message).toContain("Assalamu Alaikum");
        expect(result.message).toContain(institution.label);
        expect(result.message).toContain("JazakAllah Khair");
        expect(result.caveat).toContain("not a message from the institution");
      }
    }
  });
  it("does not assert enrolment, timetables or funding are available", () => {
    for (const institution of COMMUNITY_INSTITUTIONS) {
      const x=prepareCommunityEnquiry(institution.id,"application");
      expect(x.message).toMatch(/What are the current entry requirements/);
      expect(x.message).not.toMatch(/admissions are open|fees are free|available places|approved by/);
    }
  });
  it("keeps current source checks within user prepared questions", () => {
    const result=prepareCommunityEnquiry("rida-girls","schedule");
    expect(result.questions[1]).toMatch(/official website or dated notice/);
    expect(result.questions[2]).toMatch(/appropriate official contact route/);
  });
  it("does not infer support or facilities for SEND enquiries", () => {
    const x=prepareCommunityEnquiry("rida-boys","access");
    expect(x.questions[0]).toMatch(/Who can explain/);
    expect(x.message).not.toContain("available SEND support");
  });
  it("adds only bounded, sanitised optional context to the draft", () => {
    const result=prepareCommunityEnquiry("zakaria-masjid","volunteer","  I can help on weekends.\\n\\u0000  ");
    expect(result.message).toContain("A little more context: I can help on weekends.");
    expect(result.message).not.toContain("\\u0000");
    expect(result.message).not.toContain("\\n  ");
  });
  it("caps optional context at 240 characters", () => {
    const result=prepareCommunityEnquiry("rida-girls","application","x".repeat(300));
    expect(result.message).toContain("x".repeat(240));
    expect(result.message).not.toContain("x".repeat(241));
  });
  it("throws on unsupported institution or enquiry topic", () => {
    expect(()=>prepareCommunityEnquiry("unknown" as never,"application")).toThrow("Choose a listed institution and topic");
    expect(()=>prepareCommunityEnquiry("rida-boys","invalid" as never)).toThrow();
  });
  it("supports the six community destinations explicitly without guessing an official URL", () => {
    expect(COMMUNITY_INSTITUTIONS).toHaveLength(6);
    expect(COMMUNITY_TOPICS).toHaveLength(6);
    expect(new Set(COMMUNITY_INSTITUTIONS.map(x=>x.id)).size).toBe(6);
    expect(COMMUNITY_INSTITUTIONS.some(x=>x.id==="rida-boys")).toBe(true);
    expect(COMMUNITY_INSTITUTIONS.some(x=>x.id==="rida-girls")).toBe(true);
  });
});
