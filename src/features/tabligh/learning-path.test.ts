import { describe, expect, it } from "vitest";
import { getTablighLearningFramework, isTablighFramework } from "./learning-path";

describe("source-linked Tabligh learning frameworks", () => {
  it("exposes the six traditional teaching points in their established order", () => {
    const { overview, topics } = getTablighLearningFramework("six-points");
    expect(overview?.id).toBe("tabligh-six-points-overview");
    expect(topics.map(topic => topic.id)).toEqual([
      "tabligh-six-point-imaan-kalimah",
      "tabligh-six-point-salah",
      "tabligh-six-point-ilm-dhikr",
      "tabligh-six-point-ikram-muslimeen",
      "tabligh-six-point-ikhlas-niyyah",
      "tabligh-six-point-dawah-tabligh",
    ]);
  });

  it("keeps the Five Masjid A'maals separate from the Six Points", () => {
    const { overview, topics } = getTablighLearningFramework("five-amaals");
    expect(overview?.id).toBe("tabligh-five-masjid-amaals-overview");
    expect(topics.map(topic => topic.id)).toEqual([
      "tabligh-five-amaal-monthly-jamaat",
      "tabligh-five-amaal-weekly-gasht",
      "tabligh-five-amaal-daily-taleem",
      "tabligh-five-amaal-daily-dawah",
      "tabligh-five-amaal-daily-mashwara",
    ]);
    expect(topics.every(topic => !topic.id.includes("six-point"))).toBe(true);
  });

  it("requires source-linked Tabligh provenance for every displayed topic", () => {
    for (const framework of ["six-points", "five-amaals"] as const) {
      const { overview, topics } = getTablighLearningFramework(framework);
      expect(overview).toBeDefined();
      for (const topic of [overview!, ...topics]) {
        expect(topic.content.length).toBeGreaterThan(100);
        expect(topic.sourceTitle.length).toBeGreaterThan(10);
        expect(topic.sourceReference).toBeDefined();
        expect(topic.lastCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (topic.sourceReference?.kind === "url") {
          expect(topic.sourceReference.url).toMatch(/^https:\/\//);
        }
      }
    }
  });

  it("keeps organisational practices distinct from universal religious obligations", () => {
    const amaals = getTablighLearningFramework("five-amaals");
    expect(amaals.overview?.content).toMatch(/not extra pillars of Islam/i);
    expect(amaals.overview?.content).toMatch(/not.*universally obligatory/i);
    expect(amaals.topics[0]?.content).toMatch(/not.*universal fard/i);
    expect(amaals.topics[3]?.content).toMatch(/programme target/i);
  });

  it("does not invent current Zakaria Masjid schedules or arrangements", () => {
    const amaals = getTablighLearningFramework("five-amaals");
    for (const topic of amaals.topics) {
      expect(topic.content).toMatch(/Do not claim Zakaria|Do not invent Zakaria|Do not state.*Zakaria|does not confirm that Zakaria/i);
    }
  });

  it("recognises only the two supported framework selectors", () => {
    expect(isTablighFramework("six-points")).toBe(true);
    expect(isTablighFramework("five-amaals")).toBe(true);
    expect(isTablighFramework("seven-points")).toBe(false);
    expect(isTablighFramework("__proto__")).toBe(false);
    expect(isTablighFramework(null)).toBe(false);
  });
});
