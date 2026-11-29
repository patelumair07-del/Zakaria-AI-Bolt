import { describe, expect, it } from "vitest";
import { buildRecallDeck, summariseRecallRatings, type RecallStudyArea } from "../recall-cards";
import { summariseLearnerCourse, summariseLearnerOverall } from "../../../rc32/learnerProgress";

describe("user-supplied recall decks", () => {
  it("keeps learner source text while prompts avoid revealing the answer", () => {
    const deck = buildRecallDeck("First point about revision.\nSecond point about practice.", "Hifz review", "hifz");
    expect(deck.title).toBe("Hifz review");
    expect(deck.studyArea).toBe("hifz");
    expect(deck.cards).toHaveLength(2);
    expect(deck.cards[0]).toMatchObject({
      sourceText: "First point about revision.",
      provenance: "user_supplied",
      prompt: "Recall the key idea from note 1.",
    });
    expect(deck.cards[0].prompt).not.toContain(deck.cards[0].sourceText);
    expect(deck.cards[1].sourceText).toBe("Second point about practice.");
  });

  it("defaults an unclassified deck to general revision", () => {
    expect(buildRecallDeck("A learner supplied note.").studyArea).toBe("general");
  });

  it("rejects unrecognised study-area values at runtime", () => {
    expect(() => buildRecallDeck("A learner supplied note.", "Test", "invented" as RecallStudyArea)).toThrow("Choose a recognised study area.");
  });

  it("limits decks to 20 prompts without changing the original note input", () => {
    const notes = Array.from({ length: 24 }, (_, index) => `Point ${index + 1}.`).join("\n");
    const deck = buildRecallDeck(notes);
    expect(deck.cards).toHaveLength(20);
    expect(deck.cards[19].sourceText).toBe("Point 20.");
    expect(deck.cards[19].prompt).toBe("Recall the key idea from note 20.");
  });

  it("summarises optional self-checks without implying a mastery score", () => {
    expect(summariseRecallRatings({ a: "review", b: "nearly", c: "recalled", d: "recalled" })).toEqual({
      review: 1,
      nearly: 1,
      recalled: 2,
    });
  });

  it("returns zero counts when no self-checks were recorded", () => {
    expect(summariseRecallRatings({})).toEqual({ review: 0, nearly: 0, recalled: 0 });
  });

  it("rejects empty or oversized notes", () => {
    expect(() => buildRecallDeck(" ")).toThrow();
    expect(() => buildRecallDeck("x".repeat(6001))).toThrow();
  });
});

describe("read-only learner progress summaries", () => {
  it("counts checked tasks and only their planned minutes", () => {
    expect(summariseLearnerCourse([true, false, true], [15, 30, 45])).toEqual({
      completedTasks: 2, totalTasks: 3, completedMinutes: 60, plannedMinutes: 90, percent: 67,
    });
  });

  it("returns a safe zero summary for empty records", () => {
    expect(summariseLearnerCourse([], [])).toEqual({
      completedTasks: 0, totalTasks: 0, completedMinutes: 0, plannedMinutes: 0, percent: 0,
    });
    expect(summariseLearnerOverall([])).toEqual({
      completedTasks: 0, totalTasks: 0, completedMinutes: 0, plannedMinutes: 0, percent: 0,
    });
  });

  it("uses only matching task and minute entries if record lengths differ", () => {
    expect(summariseLearnerCourse([true, false, true], [10, 20])).toEqual({
      completedTasks: 1, totalTasks: 2, completedMinutes: 10, plannedMinutes: 30, percent: 50,
    });
  });

  it("aggregates task counts rather than averaging course percentages", () => {
    const first = summariseLearnerCourse([true, false, false], [15, 15, 15]);
    const second = summariseLearnerCourse([true, true, true], [10, 10, 10]);
    expect(summariseLearnerOverall([first, second])).toEqual({
      completedTasks: 4, totalTasks: 6, completedMinutes: 45, plannedMinutes: 75, percent: 67,
    });
  });
});
