import { describe, expect, it } from "vitest";
import { ALL_TABS } from "../navigation/full-tabs";
import { VISITOR_ROLES, VISITOR_GOALS, guidedStartRecommendations } from "./guided-start";

const valid = new Set(ALL_TABS.map(tab => tab.id));
describe("privacy-first guided start", () => {
  it("offers three distinct navigable suggestions for every role and goal", () => {
    for (const role of VISITOR_ROLES) {
      for (const goal of VISITOR_GOALS) {
        const { recommendations, title, note } = guidedStartRecommendations(role.id, goal.id);
        expect(recommendations).toHaveLength(3);
        expect(new Set(recommendations.map(item => item.page)).size).toBe(3);
        expect(recommendations.every(item => valid.has(item.page))).toBe(true);
        expect(recommendations.every(item => item.label && item.description)).toBe(true);
        expect(title.length).toBeGreaterThan(5);
        expect(note).toContain("not saved");
        expect(note).toContain("verified course availability");
      }
    }
  });
  it("uses role as well as goal to tailor the recommendations", () => {
    const student = guidedStartRecommendations("student", "learn").recommendations.map(x => x.page);
    const parent = guidedStartRecommendations("parent", "learn").recommendations.map(x => x.page);
    expect(student).not.toEqual(parent);
    expect(student).toContain("learning-goals");
    expect(parent).toContain("updates");
  });
  it("prioritises source checking for users investigating quotations", () => {
    const results = guidedStartRecommendations("visitor", "sources");
    expect(results.recommendations[0].page).toBe("quran-references");
  });
  it("prioritises official-source community links for local enquiries", () => {
    const result = guidedStartRecommendations("parent", "local");
    expect(result.recommendations[0].page).toBe("updates");
  });
  it("prioritises the private study planner when organising study", () => {
    expect(guidedStartRecommendations("student", "organise").recommendations[0].page).toBe("journey");
  });
  it("rejects unsupported options rather than inventing routes", () => {
    expect(() => guidedStartRecommendations("unknown" as never, "learn")).toThrow("Unsupported");
    expect(() => guidedStartRecommendations("student", "unsupported" as never)).toThrow("Unsupported");
  });
});
