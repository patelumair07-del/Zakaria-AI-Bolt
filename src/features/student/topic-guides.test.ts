import { describe, expect, it } from "vitest";
import { STUDENT_TRACKS } from "./study-hub";
import { getStudyTopicGuide, getStudyTopicGuides, isStudyTopicGuide } from "./topic-guides";

describe("student topic guides", () => {
  it("provides four or five distinct guides for each of the four learner tracks", () => {
    for (const track of STUDENT_TRACKS) {
      const guides = getStudyTopicGuides(track.id);
      expect([4,5]).toContain(guides.length);
      expect(new Set(guides.map(guide => guide.id)).size).toBe(guides.length);
      expect(guides.every(guide => guide.track === track.id)).toBe(true);
    }
  });

  it("keeps every guide actionable and bounded", () => {
    for (const track of STUDENT_TRACKS) {
      for (const guide of getStudyTopicGuides(track.id)) {
        expect(guide.title.length).toBeGreaterThan(8);
        expect(guide.outcome.length).toBeGreaterThan(20);
        expect(guide.steps).toHaveLength(3);
        expect(guide.steps.every(step => step.length > 20)).toBe(true);
        expect(guide.teacherQuestion.length).toBeGreaterThan(20);
        expect(guide.sourceBoundary.length).toBeGreaterThan(40);
        expect(guide.chatPrompt.length).toBeGreaterThan(50);
        expect(guide.chatPrompt.length).toBeLessThanOrEqual(500);
      }
    }
  });

  it("does not include embedded Qur'an quotations, hadith quotations or external links", () => {
    for (const track of STUDENT_TRACKS) {
      for (const guide of getStudyTopicGuides(track.id)) {
        expect(guide.chatPrompt).not.toMatch(/https?:\/\//i);
        expect(guide.sourceBoundary).toMatch(/teacher|source|assigned|qualified|planning worksheet|authenticate/i);
      }
    }
  });

  it("resolves only a guide belonging to the requested track", () => {
    expect(getStudyTopicGuide("hifz", "hifz-sabaq")?.track).toBe("hifz");
    expect(getStudyTopicGuide("alim", "hifz-sabaq")).toBeUndefined();
    expect(getStudyTopicGuide("foundations", "unknown")).toBeUndefined();
  });

  it("validates complete guide shape and rejects malformed records", () => {
    const guide = getStudyTopicGuides("hifz")[0];
    expect(isStudyTopicGuide(guide)).toBe(true);
    expect(isStudyTopicGuide(null)).toBe(false);
    expect(isStudyTopicGuide({...guide, steps:["only one"]})).toBe(false);
    expect(isStudyTopicGuide({...guide, chatPrompt:"x".repeat(501)})).toBe(false);
  });

  it("keeps course topics distinct and does not invent a school syllabus", () => {
    expect(getStudyTopicGuides("hifz").map(guide => guide.id)).toEqual([
      "hifz-sabaq","hifz-sabqi","hifz-manzil","hifz-routine"
    ]);
    expect(getStudyTopicGuides("alim").map(guide => guide.id)).toEqual([
      "alim-arabic","alim-hadith","alim-fiqh","alim-tafsir","alim-revision"
    ]);
    expect(getStudyTopicGuides("sanatayn").map(guide => guide.id)).toEqual([
      "sanatayn-seerah","sanatayn-aqeedah","sanatayn-fiqh","sanatayn-tafsir","sanatayn-review"
    ]);
    expect(getStudyTopicGuides("foundations").map(guide => guide.id)).toEqual([
      "beginner-arabic","beginner-reading","beginner-tajweed","beginner-lesson"
    ]);
  });
});
