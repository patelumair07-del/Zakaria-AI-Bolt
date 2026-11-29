import { describe, expect, it } from "vitest";
import { getNextStudyStep, summariseLearnerCourse, summariseLearnerOverall } from "../learnerProgress";

describe("local learner progress summaries", () => {
  it("counts completed tasks and minutes without changing the source arrays", () => {
    const done = [true, false, true];
    const minutes = [15, 30, 45];
    expect(summariseLearnerCourse(done, minutes)).toEqual({
      completedTasks: 2,
      totalTasks: 3,
      completedMinutes: 60,
      plannedMinutes: 90,
      percent: 67,
    });
    expect(done).toEqual([true, false, true]);
    expect(minutes).toEqual([15, 30, 45]);
  });

  it("summarises several courses using task counts rather than averaging percentages", () => {
    const rows = [
      summariseLearnerCourse([true, false, false], [10, 20, 30]),
      summariseLearnerCourse([true, true, true], [15, 15, 15]),
    ];
    expect(summariseLearnerOverall(rows)).toEqual({
      completedTasks: 4,
      totalTasks: 6,
      completedMinutes: 55,
      plannedMinutes: 105,
      percent: 67,
    });
  });

  it("returns a safe zero summary for empty records", () => {
    expect(summariseLearnerCourse([], [])).toEqual({
      completedTasks: 0,
      totalTasks: 0,
      completedMinutes: 0,
      plannedMinutes: 0,
      percent: 0,
    });
    expect(summariseLearnerOverall([]).percent).toBe(0);
  });
});


describe("next study step suggestions", () => {
  const labels = ["Sabaq", "Sabqi", "Manzil"];

  it("suggests starting when no saved session exists", () => {
    expect(getNextStudyStep(false, [], labels)).toEqual({ kind: "start", task: null, index: null });
  });

  it("selects the first unchecked task in the existing course order", () => {
    expect(getNextStudyStep(true, [true, false, false], labels)).toEqual({ kind: "continue", task: "Sabqi", index: 1 });
  });

  it("does not treat missing checkmarks as completed", () => {
    expect(getNextStudyStep(true, [true], labels)).toEqual({ kind: "continue", task: "Sabqi", index: 1 });
  });

  it("suggests reviewing or planning a new session when all listed tasks are checked", () => {
    expect(getNextStudyStep(true, [true, true, true], labels)).toEqual({ kind: "review", task: null, index: null });
  });

  it("handles an empty task catalogue without inventing a next task", () => {
    expect(getNextStudyStep(true, [], [])).toEqual({ kind: "review", task: null, index: null });
  });

  it("does not mutate the saved task array", () => {
    const done = [true, false, true];
    getNextStudyStep(true, done, labels);
    expect(done).toEqual([true, false, true]);
  });
});
