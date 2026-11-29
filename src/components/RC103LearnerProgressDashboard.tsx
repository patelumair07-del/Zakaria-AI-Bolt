import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { COURSES, COURSE_NAMES, COURSE_TASKS, blankStudy, readLegacy, type CourseId, type SavedRecord, type StudyValue } from "../features/rc32/legacyRecords";
import { getNextStudyStep, summariseLearnerCourse, summariseLearnerOverall } from "../features/rc32/learnerProgress";

type CourseRecords = Record<CourseId, SavedRecord<StudyValue>>;

function readCourseRecords(): CourseRecords {
  try {
    const store = window.localStorage;
    return Object.fromEntries(COURSES.map(id => [
      id,
      readLegacy(store, "zakaria_revision_session_v1_" + id, blankStudy),
    ])) as CourseRecords;
  } catch {
    return Object.fromEntries(COURSES.map(id => [
      id,
      { value: blankStudy(), raw: null, blocked: true, notice: "Browser storage unavailable. No data was changed." },
    ])) as CourseRecords;
  }
}

/** Read-only view of the existing local course records; it never creates or writes records. */
export function RC103LearnerProgressDashboard() {
  const [records, setRecords] = useState<CourseRecords>(readCourseRecords);
  const [refreshNotice, setRefreshNotice] = useState("Showing saved records from this browser only.");

  useEffect(() => {
    const refresh = () => {
      setRecords(readCourseRecords());
      setRefreshNotice("Progress refreshed from this browser's saved course records.");
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && !COURSES.some(id => event.key === "zakaria_revision_session_v1_" + id)) return;
      refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("zakaria-personal-record-updated", refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("zakaria-personal-record-updated", refresh);
    };
  }, []);

  const rows = useMemo(() => COURSES.map(id => {
    const record = records[id];
    return {
      id,
      name: COURSE_NAMES[id],
      record,
      summary: record.raw !== null && !record.blocked
        ? summariseLearnerCourse(record.value.done, record.value.mins)
        : null,
    };
  }), [records]);
  const available = rows.filter(row => row.summary !== null);
  const overall = summariseLearnerOverall(available.map(row => row.summary!));
  const hasSavedRecords = available.length > 0;

  return (
    <section className="rc103-learner-dashboard rc32-tool" aria-labelledby="rc103-learner-progress-title">
      <p className="rc32-eyebrow">PERSONAL LEARNING · READ-ONLY SUMMARY</p>
      <h1 id="rc103-learner-progress-title">My learning progress</h1>
      <p>This dashboard reads the five existing personal course records on this browser. It does not create a course record, save changes, upload information or assess your learning.</p>

      <section className="rc103-overall-progress" aria-label="Overall saved course progress" aria-live="polite" aria-atomic="false">
        <div>
          <span className="rc103-overall-label">Saved task checkmarks</span>
          <strong>{hasSavedRecords ? overall.completedTasks + " / " + overall.totalTasks : "No saved activity yet"}</strong>
        </div>
        {hasSavedRecords && <>
          <progress max={100} value={overall.percent} aria-label="Overall completed task percentage" />
          <div className="rc103-overall-foot">
            <span>{overall.percent}% of saved task checkboxes completed</span>
            <span>{overall.completedMinutes} of {overall.plannedMinutes} planned minutes attached to completed tasks</span>
          </div>
        </>}
      </section>

      <aside className="rc103-progress-planner" aria-label="Plan your next revision week">
        <div>
          <h2>Turn your course plans into a week</h2>
          <p>Build a draft seven-day revision plan from your saved course tasks. Review it before exporting; planning never marks tasks complete.</p>
        </div>
        <Link to="/revision">Build a seven-day revision plan</Link>
      </aside>

      <div className="rc103-course-progress-grid">
        {rows.map(({ id, name, record, summary }) => (
          <article className="rc103-course-progress-card" key={id}>
            <div className="rc103-course-progress-heading">
              <h2>{name}</h2>
              {summary && <strong>{summary.percent}%</strong>}
            </div>
            {record.blocked ? <p className="rc103-progress-unavailable" role="status">{record.notice || "Saved record unavailable. No data was changed."}</p>
              : summary ? <>
                <p>{summary.completedTasks} of {summary.totalTasks} personal tasks checked</p>
                <progress max={100} value={summary.percent} aria-label={name + " completed task percentage"} />
                <p className="rc103-progress-minutes">{summary.completedMinutes} of {summary.plannedMinutes} planned minutes are attached to checked tasks</p>
                {(() => {
                  const next = getNextStudyStep(true, record.value.done, COURSE_TASKS[id]);
                  return next.kind === "continue"
                    ? <p className="rc103-progress-next"><strong>Next suggested step:</strong> {next.task}</p>
                    : <p className="rc103-progress-next">All listed planning tasks are checked. Review your notes or plan another session when useful.</p>;
                })()}
              </> : <p className="rc103-progress-empty">No saved session for this course yet. Start by setting up your first personal study plan.</p>}
            <Link to={"/learning-goals?course=" + id}>{record.blocked ? "Open " : summary ? "Continue " : "Start "} {name} study plan</Link>
          </article>
        ))}
      </div>

      <p className="rc103-dashboard-refresh" role="status">{refreshNotice}</p>
      <p className="rc103-dashboard-caveat">Checkmarks and planned minutes are personal planning data, not verified attendance, time spent, recitation quality, teacher approval or a measure of religious knowledge. Only data saved on this website's current browser origin appears here.</p>
      <p><Link to="/learning-goals">Open Learning Goals</Link> · <Link to="/">Back to Home</Link></p>
    </section>
  );
}
