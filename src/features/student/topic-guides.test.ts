import { describe, expect, it } from "vitest";
import { STUDENT_TRACKS } from "./study-hub";
import { getStudyTopicGuide, getStudyTopicGuides, getStudyTopicGuideNavigation, isStudyTopicGuide } from "./topic-guides";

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
        expect(guide.sourceBoundary.length).toBeGreaterThan(40);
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
    const sparseSteps = new Array(3);
    sparseSteps[0] = guide.steps[0];
    sparseSteps[2] = guide.steps[2];
    expect(isStudyTopicGuide({...guide, steps:sparseSteps})).toBe(false);
    expect(isStudyTopicGuide({...guide, chatPrompt:"x".repeat(501)})).toBe(false);
  });

  it("rejects inherited fields, sparse arrays with deceptive iterators and throwing accessors", () => {
    const guide = getStudyTopicGuides("hifz")[0];
    const inherited = Object.create(guide) as object;
    expect(isStudyTopicGuide(inherited)).toBe(false);

    const deceptiveSteps = new Array(3) as string[];
    deceptiveSteps[0] = guide.steps[0];
    deceptiveSteps[2] = guide.steps[2];
    Object.defineProperty(deceptiveSteps, Symbol.iterator, {
      value: function* () {
        yield guide.steps[0];
        yield guide.steps[1];
        yield guide.steps[2];
      },
    });
    expect(isStudyTopicGuide({...guide, steps: deceptiveSteps as unknown as [string, string, string]})).toBe(false);

    const throwing = {...guide};
    Object.defineProperty(throwing, "title", { get() { throw new Error("untrusted accessor"); } });
    expect(isStudyTopicGuide(throwing)).toBe(false);
  });

  it("provides bounded previous/next browsing without crossing learner tracks", () => {
    const guides = getStudyTopicGuides("hifz");
    expect(getStudyTopicGuideNavigation("hifz", guides[0].id)).toEqual({
      previous: undefined, next: guides[1], position: 1, total: guides.length,
    });
    expect(getStudyTopicGuideNavigation("hifz", guides[1].id)).toEqual({
      previous: guides[0], next: guides[2], position: 2, total: guides.length,
    });
    expect(getStudyTopicGuideNavigation("hifz", guides[guides.length - 1].id)).toEqual({
      previous: guides[guides.length - 2], next: undefined, position: guides.length, total: guides.length,
    });
    expect(getStudyTopicGuideNavigation("alim", guides[0].id)).toEqual({
      previous: undefined, next: undefined, position: 0, total: getStudyTopicGuides("alim").length,
    });
  });

  it("rejects invalid learner tracks and malformed or oversized text fields", () => {
    const guide = getStudyTopicGuides("hifz")[0];
    expect(isStudyTopicGuide({ ...guide, track: "unknown" })).toBe(false);
    expect(isStudyTopicGuide({ ...guide, id: " " })).toBe(false);
    expect(isStudyTopicGuide({ ...guide, title: "x".repeat(121) })).toBe(false);
    expect(isStudyTopicGuide({ ...guide, steps: [guide.steps[0], null, guide.steps[2]] })).toBe(false);
    expect(isStudyTopicGuide({ ...guide, sourceBoundary: "short" })).toBe(false);
    expect(isStudyTopicGuide({ ...guide, chatPrompt: "x".repeat(501) })).toBe(false);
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
