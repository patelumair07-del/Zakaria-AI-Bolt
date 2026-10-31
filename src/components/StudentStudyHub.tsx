import { useState } from "react";
import { freshStudentSessions, resetStudentSession, studyStepsCompleted, updateStudentSession, type StudentSessions } from "../features/student/session-progress";
import { buildStudentStudyPrompt, getStudentTrack, getSelfReviewCards, nextSelfReviewIndex, STUDENT_TRACKS, type ReviewDecision, type StudentTrack, type StudyAction } from "../features/student/study-hub";

/**
 * Private-by-default study workspace. Nothing is sent to any server until
 * the user deliberately opens chat, reviews the prepared text, and presses Send.
 * Changes are held in React memory; the owning page remains mounted during navigation.
 * Closing or refreshing clears them, and the parent remounts on account changes.
 */
export function StudentStudyHub({ onPrepareChat }: { onPrepareChat: (prompt: string) => void }) {
  const [track, setTrack] = useState<StudentTrack>("hifz");
  // Each course owns its own independent state; no browser storage or uploads.
  const [sessions, setSessions] = useState<StudentSessions>(freshStudentSessions);
  const {completed,reference,flashcardVisible,cardIndex,cardDecisions,reviewFinished} = sessions[track];
  const setCompleted = (value:boolean[] | ((previous:boolean[])=>boolean[])) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,completed:typeof value==="function"?value(previous.completed):value})));
  const setReference = (value:string) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,reference:value})));
  const setFlashcardVisible = (value:boolean | ((previous:boolean)=>boolean)) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,flashcardVisible:typeof value==="function"?value(previous.flashcardVisible):value})));
  const setCardIndex = (value:number) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,cardIndex:value})));
  const setCardDecisions = (value:(ReviewDecision | null)[]) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,cardDecisions:value})));
  const setReviewFinished = (value:boolean) => setSessions(old =>
    updateStudentSession(old,track,previous=>({...previous,reviewFinished:value})));
  const [notice, setNotice] = useState("");
  const selected = getStudentTrack(track);
  const reviewDeck = getSelfReviewCards(track);
  const reviewedCount = cardDecisions.filter(item => item !== null).length;
  const morePracticeCount = cardDecisions.filter(item => item === "again").length;

  const changeTrack = (next: StudentTrack) => {
    // Both reselecting this course and visiting another one preserve its own state.
    if (next === track) return;
    setTrack(next);
    setNotice("");
  };
  const markCard = (decision: ReviewDecision) => {
    // Personal confidence labels only; no answers are graded or submitted.
    const nextDecisions = [...cardDecisions];
    nextDecisions[cardIndex] = decision;
    setCardDecisions(nextDecisions);
    const next = nextSelfReviewIndex(nextDecisions, cardIndex);
    setFlashcardVisible(false);
    if (next === -1) setReviewFinished(true);
    else setCardIndex(next);
  };
  const restartReview = () => {
    setCardDecisions([null, null, null]);
    setCardIndex(0);
    setFlashcardVisible(false);
    setReviewFinished(false);
  };
  const prepare = (action: StudyAction) => {
    // Never inject free-form notes, names or reference strings into the model
    // prompt. These fixed, curriculum-neutral prompts are the only transport.
    const question = buildStudentStudyPrompt(track, action);
    onPrepareChat(question);
  };
  return (
    <section className="v150-student-hub page-content" aria-labelledby="student-study-heading">
      <div className="v150-student-intro">
        <p className="full-page-kicker">PERSONAL STUDY WORKSPACE</p>
        <h2 id="student-study-heading">Study with Zakaria AI</h2>
        <p>Hifz revision, Islamic studies, quizzes and guided explanations — one manageable step at a time. No account needed.</p>
      </div>
      <div className="v150-study-tracks" role="group" aria-label="Choose a study course">
        {STUDENT_TRACKS.map(item => (
          <button key={item.id} type="button" className={track === item.id ? "selected" : ""}
            aria-pressed={track === item.id} onClick={() => changeTrack(item.id)}>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>
      <section className="v155-course-progress" aria-label="My four course progress bars">
        <p>Session-only checklist progress across courses — not a grade, attendance or religious-merit measure.</p>
        <div className="v155-course-progress-grid">
          {STUDENT_TRACKS.map(course => {
            const done = studyStepsCompleted(sessions[course.id]);
            return <div className="v155-course-progress-item" key={course.id}>
              <div className="v155-progress-label"><strong>{course.title}</strong><span>{done} / {course.tasks.length}</span></div>
              <div className="v155-progress-track" role="progressbar"
                aria-label={`${course.title} study checklist progress`} aria-valuemin={0} aria-valuemax={course.tasks.length} aria-valuenow={done}>
                <span style={{width:`${Math.round(done/course.tasks.length*100)}%`}} />
              </div>
            </div>;
          })}
        </div>
      </section>

      <div className="v150-study-grid">
        <section className="v150-study-panel" aria-labelledby="v150-plan-title">
          <p className="full-page-kicker">YOUR PLAN</p>
          <h3 id="v150-plan-title">Today's {selected.title} session</h3>
          <p>Tick what you have practised. These are suggestions, not grades, attendance records or a teacher's assessment.</p>
          <div className="v150-study-checklist">
            {selected.tasks.map((task, index) => (
              <label key={task} className={completed[index] ? "completed" : ""}>
                <input type="checkbox" checked={completed[index]}
                  onChange={event => {
                    setCompleted(previous => previous.map((done, i) => i === index ? event.target.checked : done));
                    setNotice("");
                  }} />
                <span>{task}</span>
              </label>
            ))}
          </div>
          <p className="v150-study-progress" role="status">{completed.filter(Boolean).length} of {selected.tasks.length} practice steps ticked — no streaks or ranking.</p>
          <label className="v150-study-label" htmlFor="v150-study-reference">Optional portion or lesson reminder</label>
          <input id="v150-study-reference" type="text" value={reference}
            onChange={event => { setReference(event.target.value); setNotice(""); }}
            maxLength={90} autoComplete="off" placeholder="e.g. teacher-assigned lesson or surah reference" />
          <p className="v150-study-hint">This course's reminder stays in this open browser session, including when you switch pages. It isn't added to an AI question or uploaded. Closing or refreshing clears it.</p>
          <button type="button" className="v150-reset-btn" onClick={() => {
            setSessions(old => resetStudentSession(old,track));
            setNotice("Only this course's checklist, reminder and self-review were cleared.");
          }}>Clear this session</button>
          <p role="status" aria-live="polite">{notice}</p>
        </section>

        <section className="v150-study-panel" aria-labelledby="v150-card-title">
          <p className="full-page-kicker">SELF-REVIEW CARDS</p>
          <h3 id="v150-card-title">Practice, then check the guidance</h3>
          <p role="status" className="v151-review-count">Card {Math.min(cardIndex + 1, reviewDeck.length)} of {reviewDeck.length} · {reviewedCount} reviewed</p>
          {reviewFinished ? (
            <div className="v151-review-finished">
              <p><strong>Review complete for now.</strong> You marked all {reviewDeck.length} cards comfortable.</p>
              <p>These are your self-reported study feelings, not a test of Qur'an recitation or religious accuracy.</p>
              <button type="button" className="v150-card-reveal" onClick={restartReview}>Review cards again</button>
            </div>
          ) : (
            <>
              <p className="v150-flashcard-question">{reviewDeck[cardIndex].front}</p>
              <button type="button" className="v150-card-reveal" aria-expanded={flashcardVisible}
                aria-controls="v150-flashcard-answer" onClick={() => setFlashcardVisible(current => !current)}>
                {flashcardVisible ? "Hide guidance" : "Reveal guidance"}
              </button>
              <div id="v150-flashcard-answer" hidden={!flashcardVisible} className="v150-card-answer">
                <p>{reviewDeck[cardIndex].back}</p>
              </div>
              {flashcardVisible && (
                <div className="v151-review-decisions" role="group" aria-label="How confident do you feel about this study topic?">
                  <button type="button" onClick={() => markCard("again")}>Needs more practice</button>
                  <button type="button" onClick={() => markCard("comfortable")}>Comfortable for now</button>
                </div>
              )}
            </>
          )}
          <p className="v150-study-hint" role="status">{morePracticeCount > 0
            ? `${morePracticeCount} topic${morePracticeCount === 1 ? "" : "s"} marked for more practice. You'll revisit these after unseen cards.`
            : "Reveal each card and choose how confident you feel. These are study prompts, not graded religious answers."}</p>
        </section>
      </div>

      <section className="v150-study-panel v150-study-ai" aria-labelledby="v150-ai-title">
        <p className="full-page-kicker">ASK • REVISE • LEARN</p>
        <h3 id="v150-ai-title">Get help like a study partner</h3>
        <p>Pick how to learn. We'll prepare a question in Zakaria AI's existing chat so you can review it before sending. The Study together mode will be selected automatically.</p>
        <div className="v150-study-ai-actions">
          <button type="button" onClick={() => prepare("explain")}>Explain step by step <span aria-hidden="true">→</span></button>
          <button type="button" onClick={() => prepare("quiz")}>Quiz me, one question at a time <span aria-hidden="true">→</span></button>
          <button type="button" onClick={() => prepare("plan")}>Help me make a revision plan <span aria-hidden="true">→</span></button>
        </div>
        <p className="v150-study-hint">Chat is still in private testing. A prepared question is not an AI answer; no text is sent until you press Send. For Hifz, a teacher must listen to and correct your recitation.</p>
      </section>
      <div className="v150-study-disclaimer" role="note">
        <strong>Teacher first, AI second.</strong> Course syllabuses differ. Zakaria AI does not hear recitation, authenticate Hadith from memory, grade Tajweed, issue fatwas, certify Hifz or claim to be a school or mosque service. Use your own teacher's materials and verified references.
      </div>
    </section>
  );
}
