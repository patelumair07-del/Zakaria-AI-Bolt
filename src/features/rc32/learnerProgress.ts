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
