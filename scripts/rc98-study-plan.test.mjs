import assert from "node:assert/strict";
import { buildStudyPlan, makePlanText } from "../src/features/rc45/studyPlan.mjs";

const tasks = [
  { course: "hifz", index: 0, label: "New memorisation", done: false, minutes: 30 },
  { course: "arabic", index: 0, label: "Vocabulary", done: false, minutes: 15 },
  { course: "alim", index: 0, label: "Completed topic", done: true, minutes: 10 },
];
const settings = (overrides = {}) => ({
  start: "2026-11-30",
  budgets: [30, 30, 0, 0, 0, 0, 0],
  courses: ["hifz", "arabic"],
  strategy: "balanced",
  block: 15,
  ...overrides,
});

const balanced = buildStudyPlan(tasks, settings());
assert.equal(balanced.planned, 45);
assert.equal(balanced.total, 45);
assert.equal(balanced.unscheduled, 0);
assert.deepEqual(balanced.days.map(day => day.planned), [30, 15, 0, 0, 0, 0, 0]);
assert.deepEqual(balanced.days[0].blocks.map(block => block.course), ["hifz", "arabic"]);
assert.deepEqual(balanced.days[0].blocks.map(block => block.minutes), [15, 15]);
assert.deepEqual(balanced.courseTotals, [
  { course: "hifz", totalMinutes: 30, plannedMinutes: 30, remainingMinutes: 0 },
  { course: "arabic", totalMinutes: 15, plannedMinutes: 15, remainingMinutes: 0 },
]);

const courseFirst = buildStudyPlan(tasks, settings({ strategy: "course-first" }));
assert.deepEqual(courseFirst.days[0].blocks.map(block => block.course), ["hifz", "hifz"]);
assert.equal(courseFirst.days[1].blocks[0].course, "arabic");

const partial = buildStudyPlan(tasks, settings({ budgets: [10, 0, 0, 0, 0, 0, 0] }));
assert.equal(partial.planned, 10);
assert.equal(partial.unscheduled, 35);
assert.deepEqual(partial.courseTotals.map(row => row.remainingMinutes), [20, 15]);

const restDay = buildStudyPlan(tasks, settings({ budgets: [0, 0, 30, 0, 0, 0, 0] }));
assert.equal(restDay.days[0].planned, 0);
assert.equal(restDay.days[2].planned, 30);

const emptyCourse = buildStudyPlan(tasks, settings({ courses: ["hifz", "arabic", "sanatayn"] }));
assert.deepEqual(emptyCourse.courseTotals[2], {
  course: "sanatayn", totalMinutes: 0, plannedMinutes: 0, remainingMinutes: 0,
});

const exported = makePlanText(balanced, {
  hifz: "Hifz", arabic: "Arabic", alim: "Alimiyyah", sanatayn: "Sanatayn", naazirah: "Naazirah",
});
assert.match(exported, /Course workload/);
assert.match(exported, /Hifz: 30 planned of 30 min/);
assert.match(exported, /Arabic: 15 planned of 15 min/);

assert.throws(() => buildStudyPlan(tasks, settings({ budgets: [30, 30] })), /valid study settings/);
assert.throws(() => buildStudyPlan(tasks, settings({ start: "2026-02-30" })), /valid seven-day date range/);
assert.throws(() => buildStudyPlan([{ ...tasks[0] }, { ...tasks[0] }], settings()), /duplicate study task/);
const sparse = new Array(1);
assert.throws(() => buildStudyPlan(sparse, settings()), /Invalid study tasks/);
assert.throws(() => buildStudyPlan(tasks, settings({ courses: ["hifz", "hifz"] })), /valid study settings/);

console.log("RC98 study planner: 23 assertions passed");
