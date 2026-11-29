/** Pure summary helpers for the learner's existing local revision records. */
export interface LearnerCourseProgress {
  completedTasks: number;
  totalTasks: number;
  completedMinutes: number;
  plannedMinutes: number;
  percent: number;
}

export function summariseLearnerCourse(done: readonly boolean[], minutes: readonly number[]): LearnerCourseProgress {
  const totalTasks = Math.min(done.length, minutes.length);
  const completedTasks = done.slice(0, totalTasks).filter(Boolean).length;
  const plannedMinutes = minutes.slice(0, totalTasks).reduce((sum, value) => sum + value, 0);
  const completedMinutes = minutes.slice(0, totalTasks).reduce((sum, value, index) => sum + (done[index] ? value : 0), 0);
  return {
    completedTasks,
    totalTasks,
    completedMinutes,
    plannedMinutes,
    percent: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
  };
}

export function summariseLearnerOverall(rows: readonly LearnerCourseProgress[]): LearnerCourseProgress {
  const completedTasks = rows.reduce((sum, row) => sum + row.completedTasks, 0);
  const totalTasks = rows.reduce((sum, row) => sum + row.totalTasks, 0);
  const completedMinutes = rows.reduce((sum, row) => sum + row.completedMinutes, 0);
  const plannedMinutes = rows.reduce((sum, row) => sum + row.plannedMinutes, 0);
  return {
    completedTasks,
    totalTasks,
    completedMinutes,
    plannedMinutes,
    percent: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
  };
}

export type NextStudyStep =
  | { kind: "start"; task: null; index: null }
  | { kind: "continue"; task: string; index: number }
  | { kind: "review"; task: null; index: null };

/** Suggests the next unchecked planning item without changing the saved record. */
export function getNextStudyStep(
  hasSavedRecord: boolean,
  done: readonly boolean[],
  taskLabels: readonly string[],
): NextStudyStep {
  if (!hasSavedRecord) return { kind: "start", task: null, index: null };
  const index = taskLabels.findIndex((_, taskIndex) => done[taskIndex] !== true);
  const task = index >= 0 ? taskLabels[index] : undefined;
  if (index < 0 || task === undefined) return { kind: "review", task: null, index: null };
  return { kind: "continue", task, index };
}
