import { useEffect, useState } from "react";
import { buildStudySession, getStudyReviewCards, nextReviewCardIndex, STUDY_DURATIONS, type StudyDuration } from "../features/student/study-session";
import { attachPrivatePageLifecycle } from "../features/privacy/page-lifecycle";
import { buildStudentStudyPrompt, getStudentTrack, STUDENT_TRACKS, type StudentTrack, type StudyAction } from "../features/student/study-hub";

/**
 * Private-by-default study workspace. Nothing is sent to any server until
 * the user deliberately opens chat, reviews the prepared text, and presses Send.
 * Changes are held in React memory; leaving this page clears them.
 */
export function StudentStudyHub({ onPrepareChat }: { onPrepareChat: (prompt: string) => void }) {
  const [track, setTrack] = useState<StudentTrack>("hifz");
  const [completed, setCompleted] = useState<boolean[]>([false, false, false]);
  const [reference, setReference] = useState("");
  const [flashcardVisible, setFlashcardVisible] = useState(false);
  const [duration, setDuration] = useState<StudyDuration>(30);
  const [cardIndex, setCardIndex] = useState(0);
  const [reviewAgain, setReviewAgain] = useState<boolean[]>([false, false, false]);
  const [notice, setNotice] = useState("");
  const selected = getStudentTrack(track);
  const cards = getStudyReviewCards(track);
  const studyBlocks = buildStudySession(track, duration);
  const currentCard = cards[cardIndex];

  // Clear private study notes and progress on document exit / BFCache restore.
  // In-app route switches already unmount the Study Hub.
  useEffect(() => attachPrivatePageLifecycle(window, () => {
    setCompleted([false, false, false]);
    setReference("");
    setCardIndex(0);
    setReviewAgain([false, false, false]);
    setFlashcardVisible(false);
    setNotice("");
  }), []);

  const changeTrack = (next: StudentTrack) => {
    setTrack(next);
    setCompleted([false, false, false]);
    setReference("");
    setFlashcardVisible(false);
    setCardIndex(0);
    setReviewAgain([false, false, false]);
    setNotice("");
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

      <div className="v150-study-grid">
        <section className="v150-study-panel" aria-labelledby="v150-plan-title">
          <p className="full-page-kicker">YOUR PLAN</p>
          <h3 id="v150-plan-title">Today's {selected.title} session</h3>
          <p>Choose your available time, then tick each practice block. These are suggestions, not grades, attendance records or a teacher's assessment.</p>
          <fieldset className="v151-duration-options">
            <legend>Time available for study</legend>
            {STUDY_DURATIONS.map(minutes => (
              <label key={minutes} className={duration === minutes ? "selected" : ""}>
                <input type="radio" name="study-duration" value={minutes}
                  checked={duration === minutes} onChange={() => setDuration(minutes)} />
                <span>{minutes} min</span>
              </label>
            ))}
          </fieldset>
          <p className="v151-session-time" role="status">Your {duration}-minute study plan — adjust the portions to your teacher's guidance.</p>
          <div className="v150-study-checklist">
            {studyBlocks.map((block, index) => (
              <label key={block.label} className={completed[index] ? "completed" : ""}>
                <input type="checkbox" checked={completed[index]}
                  onChange={event => {
                    setCompleted(previous => previous.map((done, i) => i === index ? event.target.checked : done));
                    setNotice("");
                  }} />
                <span>{block.label} <small>{block.minutes} min suggested</small></span>
              </label>
            ))}
          </div>
          <p className="v150-study-progress" role="status">{completed.filter(Boolean).length} of {selected.tasks.length} practice steps ticked — no streaks or ranking.</p>
          <label className="v150-study-label" htmlFor="v150-study-reference">Optional portion or lesson reminder</label>
          <input id="v150-study-reference" type="text" value={reference}
            onChange={event => { setReference(event.target.value); setNotice(""); }}
            maxLength={90} autoComplete="off" placeholder="e.g. teacher-assigned lesson or surah reference" />
          <p className="v150-study-hint">Your reminder stays on this open page only. It isn't added to an AI question or uploaded.</p>
          <button type="button" className="v150-reset-btn" onClick={() => {
            setCompleted([false, false, false]); setReference(""); setFlashcardVisible(false);
            setCardIndex(0); setReviewAgain([false, false, false]); setDuration(30);
            setNotice("Session checklist, review cards and reminder cleared.");
          }}>Clear this session</button>
          <p role="status" aria-live="polite">{notice}</p>
        </section>

        <section className="v150-study-panel" aria-labelledby="v150-card-title">
          <p className="full-page-kicker">SELF-QUIZ</p>
          <h3 id="v150-card-title">Revision flashcards</h3>
          <p className="v151-card-count" aria-live="polite">Card {cardIndex + 1} of {cards.length}</p>
          <p className="v150-flashcard-question">{currentCard.front}</p>
          <button type="button" className="v150-card-reveal" aria-expanded={flashcardVisible}
            aria-controls="v150-flashcard-answer" onClick={() => setFlashcardVisible(current => !current)}>
            {flashcardVisible ? "Hide guidance" : "Reveal guidance"}
          </button>
          <div id="v150-flashcard-answer" hidden={!flashcardVisible} className="v150-card-answer">
            <p>{currentCard.back}</p>
          </div>
          <div className="v151-card-actions">
            <button type="button" className="v150-card-reveal"
              aria-pressed={reviewAgain[cardIndex]}
              onClick={() => setReviewAgain(previous => previous.map((flag, i) => i === cardIndex ? !flag : flag))}>
              {reviewAgain[cardIndex] ? "Remove from practice list" : "Practise this again"}
            </button>
            <button type="button" className="v150-card-reveal" onClick={() => {
              setCardIndex(previous => nextReviewCardIndex(previous, cards.length));
              setFlashcardVisible(false);
            }}>Next card →</button>
          </div>
          <p className="v151-card-review-summary" role="status">{reviewAgain.filter(Boolean).length} of {cards.length} cards marked for more practice, only on this page.</p>
          <p className="v150-study-hint">Guidance is about study skills, not a religious ruling or an assessment of your recitation.</p>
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
