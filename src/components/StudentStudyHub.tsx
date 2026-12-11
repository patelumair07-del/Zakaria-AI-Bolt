import { useEffect, useLayoutEffect, useRef, useState, type SetStateAction } from "react";
import { checksFromCourses, forgetPracticeProgress, getPracticeStorage, progressKeyForAccount, readPracticeProgress, savePracticeProgress } from "../features/student/progress-storage";
import { applyStudyProgressBackup, createStudyProgressBackup, parseStudyProgressBackup, STUDY_PROGRESS_BACKUP_MAX_BYTES, type ParsedStudyProgressBackup } from "../features/student/study-progress-backup";
import { attachPrivatePageLifecycle } from "../features/privacy/page-lifecycle";
import { StudyFocusTimer } from "./StudyFocusTimer";
import { buildStudentStudyPrompt, getStudentTrack, getSelfReviewCards, nextSelfReviewIndex, nextPracticeTaskIndex, getLearningJourney, nextLearningJourneyStage, getStudyResources, STUDENT_TRACKS, type ReviewDecision, type StudentTrack, type StudyAction, type StudyResourceRoute } from "../features/student/study-hub";
import { getStudyTopicGuideNavigation, getStudyTopicGuides } from "../features/student/topic-guides";

type CourseSession = {
 completed:boolean[]; journeyCompleted:boolean[]; topicGuideChecks:Record<string,boolean[]>; recallQuestionDraft:string; recallAnswerDraft:string; recallCard:{question:string;answer:string}|null; recallRevealed:boolean; reference:string; hifzPortions:{sabaq:string;sabqi:string;manzil:string};
 flashcardVisible:boolean; cardIndex:number; cardDecisions:(ReviewDecision|null)[]; reviewFinished:boolean;
};
function emptyCourse(track:StudentTrack):CourseSession{
 return {completed:[false,false,false],journeyCompleted:getLearningJourney(track).map(()=>false),topicGuideChecks:{},recallQuestionDraft:"",recallAnswerDraft:"",recallCard:null,recallRevealed:false,reference:"",hifzPortions:{sabaq:"",sabqi:"",manzil:""},flashcardVisible:false,cardIndex:0,cardDecisions:getSelfReviewCards(track).map(()=>null),reviewFinished:false};
}
function initialCourses():Record<StudentTrack,CourseSession>{
 return {hifz:emptyCourse("hifz"),alim:emptyCourse("alim"),sanatayn:emptyCourse("sanatayn"),foundations:emptyCourse("foundations")};
}

/**
 * Private-by-default study workspace. Nothing is sent to any server until
 * the user deliberately opens chat, reviews the prepared text, and presses Send.
 * Each course stays independent in React memory across page navigation. Account
 * switches and page exit erase transient data. Only 12 explicit checkmarks can
 * optionally be stored unencrypted on this browser, never private notes or chats.
 */
function restoredCourses(accountId: string | null): Record<StudentTrack, CourseSession> {
  const courses = initialCourses();
  const saved = readPracticeProgress(getPracticeStorage(), accountId);
  if (saved) {
    for (const track of STUDENT_TRACKS) courses[track.id].completed = saved.courses[track.id].slice();
  }
  return courses;
}
export function StudentStudyHub({ onPrepareChat, onNavigate, accountId = null, isPageActive = false }: { onPrepareChat: (prompt: string) => void; onNavigate: (section: StudyResourceRoute) => void; accountId?: string | null; isPageActive?: boolean }) {
  const [track,setTrack]=useState<StudentTrack>("hifz");
  const [topicGuideId,setTopicGuideId]=useState("hifz-sabaq");
  const [courses,setCourses]=useState<Record<StudentTrack,CourseSession>>(() => restoredCourses(accountId));
  const [saveCheckmarks,setSaveCheckmarks]=useState(() => readPracticeProgress(getPracticeStorage(),accountId) !== null);
  const leavingRef=useRef(false);
  const crossTabPausedRef=useRef(false);
  const [notice,setNotice]=useState("");
  const [pendingBackup,setPendingBackup]=useState<ParsedStudyProgressBackup|null>(null);
  const backupInputRef=useRef<HTMLInputElement>(null);
  const {completed,journeyCompleted,reference,hifzPortions,flashcardVisible,cardIndex,cardDecisions,reviewFinished,recallQuestionDraft,recallAnswerDraft,recallCard,recallRevealed}=courses[track];
  const updateCourse=<K extends keyof CourseSession,>(field:K,action:SetStateAction<CourseSession[K]>)=>{
    setCourses(previous=>{
      const course=previous[track];
      const updated=typeof action==="function"?(action as (v:CourseSession[K])=>CourseSession[K])(course[field]):action;
      return {...previous,[track]:{...course,[field]:updated}};
    });
  };
  const setCompleted=(value:SetStateAction<boolean[]>)=>updateCourse("completed",value);
  const setReference=(value:SetStateAction<string>)=>updateCourse("reference",value);
  const setHifzPortion=(portion:keyof CourseSession["hifzPortions"],value:string)=>{
    updateCourse("hifzPortions",previous=>({...previous,[portion]:value.slice(0,90)}));
    setNotice("");
  };
  const setFlashcardVisible=(value:SetStateAction<boolean>)=>updateCourse("flashcardVisible",value);
  const setCardIndex=(value:SetStateAction<number>)=>updateCourse("cardIndex",value);
  const setCardDecisions=(value:SetStateAction<(ReviewDecision|null)[]>)=>updateCourse("cardDecisions",value);
  const setReviewFinished=(value:SetStateAction<boolean>)=>updateCourse("reviewFinished",value);
  const activeAccountRef=useRef(accountId);
  const skipNextProgressSaveRef=useRef(false);
  // Invalidate asynchronous file reads whenever the account or selected file changes.
  const backupReadGenerationRef=useRef(0);
  // Account changes are a hard boundary for transient study data. Reset before
  // the persistence effect runs so the previous account can never be written
  // under the newly selected account's storage key.
  useLayoutEffect(() => {
    if (activeAccountRef.current === accountId) return;
    activeAccountRef.current = accountId;
    backupReadGenerationRef.current += 1;
    skipNextProgressSaveRef.current = true;
    leavingRef.current = false;
    crossTabPausedRef.current = false;
    setCourses(restoredCourses(accountId));
    setSaveCheckmarks(readPracticeProgress(getPracticeStorage(), accountId) !== null);
    setTrack("hifz");
    setTopicGuideId("hifz-sabaq");
    setPendingBackup(null);
    if (backupInputRef.current) backupInputRef.current.value = "";
    setNotice("Account changed. Previous in-session study notes, reminders and review decisions were cleared.");
  }, [accountId]);
  // This workspace stays mounted while the user changes tabs. Treat leaving the
  // Study Hub as a privacy boundary: discard transient work, but restore only
  // the explicitly opted-in checkmarks from this account's device record.
  const wasPageActiveRef = useRef(isPageActive);
  useLayoutEffect(() => {
    if (isPageActive) {
      wasPageActiveRef.current = true;
      return;
    }
    if (!wasPageActiveRef.current) return;
    wasPageActiveRef.current = false;
    // The following render may still run the previous passive save effect.
    // Suppress that one write so transient checkmarks cannot leak into storage.
    skipNextProgressSaveRef.current = true;
    backupReadGenerationRef.current += 1;
    setPendingBackup(null);
    if (backupInputRef.current) backupInputRef.current.value = "";
    leavingRef.current = false;
    crossTabPausedRef.current = false;
    setCourses(restoredCourses(accountId));
    setSaveCheckmarks(readPracticeProgress(getPracticeStorage(), accountId) !== null);
    setTrack("hifz");
    setTopicGuideId("hifz-sabaq");
    setNotice("You left Student Study Hub. Unsaved checkmarks, learning-route progress, topic checklists, notes, reminders, recall cards and review work were cleared. Previously saved checkmarks remain available on this browser.");
  }, [isPageActive, accountId]);
  useEffect(() => {
    if (skipNextProgressSaveRef.current) {
      skipNextProgressSaveRef.current = false;
      return;
    }
    if (!saveCheckmarks || leavingRef.current || crossTabPausedRef.current) return;
    if (!savePracticeProgress(getPracticeStorage(), accountId, checksFromCourses(courses), Date.now())) {
      setSaveCheckmarks(false);
      setNotice("Browser storage is unavailable. Checkmarks remain only in this open session; any older saved copy may still exist.");
    }
  }, [courses, saveCheckmarks, accountId]);
  // Storage events fire in *other* tabs only. A revocation in one tab must
  // immediately prevent this tab from silently recreating the deleted record.
  useEffect(() => {
    // Keep one listener for the component lifetime. Resolve the active account
    // at event time so queued events from the previous account cannot pause or
    // alter the newly selected account's save controls.
    const onStorage = (event: StorageEvent) => {
      const activeKey = progressKeyForAccount(activeAccountRef.current);
      if (event.key !== null && event.key !== activeKey) return;
      crossTabPausedRef.current = true;
      setSaveCheckmarks(false);
      setNotice("Saved practice changed in another tab. Device saving is paused here to protect that choice. Review your checkmarks before choosing to save again.");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    const detachLifecycle = attachPrivatePageLifecycle(window, () => {
      // Invalidate pending file reads as well as clearing visible private state.
      // A delayed File.text() must not repopulate a preview after pagehide/BFCache restore.
      backupReadGenerationRef.current += 1;
      setPendingBackup(null);
      // A BFCache exit must never replace an opted-in saved record with empty progress.
      leavingRef.current = true;
      setSaveCheckmarks(false);
      setCourses(initialCourses());
      setTrack("hifz");
      setNotice("Private in-session study work cleared. If you saved checkmarks earlier, reload this page to restore them.");
    });
    return () => {
      // Prevent a File.text() promise from updating state after this component unmounts.
      backupReadGenerationRef.current += 1;
      detachLifecycle();
    };
  }, []);
  const toggleDeviceSave = (enabled:boolean) => {
    // A user can opt back in after BFCache restoration without reloading.
    leavingRef.current=false;
    crossTabPausedRef.current = !enabled;
    if (!enabled) {
      const removed=forgetPracticeProgress(getPracticeStorage(),accountId);
      setSaveCheckmarks(false);
      setNotice(removed ? "Device saving OFF. Saved checkmarks erased; current practice remains in this open page."
        : "Device saving OFF, but the stored copy could not be erased. Clear this site's browser data if necessary.");
      return;
    }
    const saved=savePracticeProgress(getPracticeStorage(),accountId,checksFromCourses(courses),Date.now());
    if (saved) {
      setSaveCheckmarks(true);
      setNotice("Checkmarks can now be restored after a refresh on this browser. No notes, chat or Salah times were saved.");
    } else {
      setSaveCheckmarks(false);
      setNotice("Could not save to this browser. Your work is still available in this open session.");
    }
  };
  const clearStoredCopy = () => {
    crossTabPausedRef.current = true;
    const removed=forgetPracticeProgress(getPracticeStorage(),accountId);
    setSaveCheckmarks(false);
    setNotice(removed ? "Saved checkmarks permanently removed from this browser. Current session work remains."
      : "Could not erase the browser copy. Clear this site's browser data to remove it.");
  };
  const exportProgressBackup = () => {
    try {
      const backup = createStudyProgressBackup(checksFromCourses(courses));
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `zakaria-ai-study-checkmarks-${new Date().toISOString().slice(0, 10)}.json`;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("A portable backup of your 12 course checkmarks was created. It contains no notes or account details.");
    } catch {
      setNotice("The backup could not be created. Your current study session has not been changed.");
    }
  };
  const handleBackupFile = async (file: File | undefined) => {
    const generation = ++backupReadGenerationRef.current;
    const accountAtSelection = activeAccountRef.current;
    setPendingBackup(null);
    if (!file) return;
    if (file.size > STUDY_PROGRESS_BACKUP_MAX_BYTES) {
      if (generation !== backupReadGenerationRef.current || accountAtSelection !== activeAccountRef.current) return;
      setNotice("That file is larger than 4 KB. Choose a Zakaria AI study backup.");
      if (backupInputRef.current) backupInputRef.current.value = "";
      return;
    }
    try {
      const raw = await file.text();
      // File.text() is asynchronous. Never let a read started in one account
      // publish a restore preview or notice after an account/file transition.
      if (generation !== backupReadGenerationRef.current || accountAtSelection !== activeAccountRef.current) return;
      const parsed = parseStudyProgressBackup(raw);
      setPendingBackup(parsed);
      const count = Object.values(parsed.courses).reduce((total, items) => total + items.filter(Boolean).length, 0);
      setNotice(`Backup checked. It contains ${count} of 12 self-ticked steps. Review the details before restoring.`);
    } catch (error) {
      if (generation !== backupReadGenerationRef.current || accountAtSelection !== activeAccountRef.current) return;
      setNotice(error instanceof Error ? error.message : "This file could not be read as a study backup.");
    } finally {
      if (generation === backupReadGenerationRef.current && accountAtSelection === activeAccountRef.current && backupInputRef.current) {
        backupInputRef.current.value = "";
      }
    }
  };
  const restoreProgressBackup = () => {
    if (!pendingBackup) return;
    setCourses(previous => applyStudyProgressBackup(previous, pendingBackup));
    leavingRef.current = false;
    const saved = saveCheckmarks
      ? savePracticeProgress(getPracticeStorage(), accountId, pendingBackup.courses, Date.now())
      : false;
    crossTabPausedRef.current = !saved;
    setSaveCheckmarks(saveCheckmarks && saved);
    setPendingBackup(null);
    setNotice(saved
      ? "The 12 checkmarks were restored and saved to this browser for this account. Other study notes and session work were left unchanged."
      : saveCheckmarks
        ? "The 12 checkmarks were restored for this open session only. Browser saving failed, so they were not saved for a later visit."
        : "The 12 checkmarks were restored for this open session. Device saving remains OFF; enable it separately if you want this browser to keep them after you leave.");
  };
  const savedCount=Object.values(courses).reduce((total,course)=>total+course.completed.filter(Boolean).length,0);
  const selected = getStudentTrack(track);
  const nextTaskIndex = nextPracticeTaskIndex(completed);
  const journey = getLearningJourney(track);
  const resources = getStudyResources(track);
  const topicGuides = getStudyTopicGuides(track);
  const selectedTopicGuide = topicGuides.find(guide=>guide.id===topicGuideId) ?? topicGuides[0];
  const topicNavigation = getStudyTopicGuideNavigation(track, selectedTopicGuide.id);
  const selectedGuideChecks = courses[track].topicGuideChecks[selectedTopicGuide.id] ?? [false, false, false];
  const nextJourneyIndex = nextLearningJourneyStage(journeyCompleted);
  const reviewDeck = getSelfReviewCards(track);
  const reviewedCount = cardDecisions.filter(item => item !== null).length;
  const morePracticeCount = cardDecisions.filter(item => item === "again").length;

  const changeTrack=(next:StudentTrack)=>{
    // Preserve each course's checklist, reminder and self-review independently.
    if(next===track)return;setTrack(next);setTopicGuideId(getStudyTopicGuides(next)[0].id);setNotice("");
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
    setCardDecisions(reviewDeck.map(()=>null));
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
      <section className="v157-save-controls" aria-labelledby="v157-save-title">
        <h3 id="v157-save-title">Keep practice progress on this device (optional)</h3>
        <label htmlFor="v157-device-save">
          <input id="v157-device-save" type="checkbox" checked={saveCheckmarks}
            onChange={event=>toggleDeviceSave(event.target.checked)} />
          Save my 12 course checkmarks on this browser
        </label>
        <p>Saving starts <strong>OFF</strong> unless you previously chose it on this browser for this account.
          Only the checkmarks are saved. Lesson reminders, private notes, flashcard decisions,
          chat messages, Salah times and religious answers are never included.</p>
        <p>Current checkmarks: {savedCount} of 12 self-ticked. Storage is <strong>not encrypted</strong>;
          others using this browser profile may be able to read it. It is never synced to another device or uploaded.</p>
        <button type="button" className="v157-forget-saved" onClick={clearStoredCopy}>Forget saved checkmarks on this device</button>
        <div className="v158-backup-actions" aria-label="Study progress backup">
          <button type="button" onClick={exportProgressBackup}>Download checkmark backup</button>
          <button type="button" onClick={() => backupInputRef.current?.click()}>Choose backup to restore</button>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            aria-label="Choose a Zakaria AI study backup file"
            hidden
            onChange={event => { void handleBackupFile(event.currentTarget.files?.[0]); }}
          />
        </div>
        {pendingBackup && (
          <div className="v158-backup-pending" role="group" aria-label="Review study backup before restoring">
            <p>
              <strong>Backup ready to restore.</strong> Exported {new Date(pendingBackup.exportedAt).toLocaleString()}.
              It contains {Object.values(pendingBackup.courses).reduce((total, items) => total + items.filter(Boolean).length, 0)} of 12 checkmarks.
              Review the per-course comparison before confirming. Restoring replaces only those 12 checkmarks in this session. If device saving is already enabled, the current account's browser record is updated too.
            </p>
            <ul className="v158-backup-course-diff" aria-label="Checkmark comparison by course and task">
              {STUDENT_TRACKS.map(item => {
                const beforeChecks = courses[item.id].completed;
                const afterChecks = pendingBackup.courses[item.id];
                const before = beforeChecks.filter(Boolean).length;
                const after = afterChecks.filter(Boolean).length;
                return <li key={item.id}>
                  <div className="v158-backup-course-heading">
                    <span>{item.title}</span>
                    <strong>{before} / 3 <span aria-hidden="true">→</span> {after} / 3</strong>
                    <small>{before === after ? "No count change" : after > before ? `+${after - before} checkmarks` : `${before - after} fewer checkmarks`}</small>
                  </div>
                  <ul className="v158-backup-task-diff">
                    {item.tasks.map((task, index) => (
                      <li key={task}>
                        <span>{task}</span>
                        <strong>{beforeChecks[index] ? "Ticked" : "Unticked"} <span aria-hidden="true">→</span> {afterChecks[index] ? "Ticked" : "Unticked"}</strong>
                      </li>
                    ))}
                  </ul>
                </li>;
              })}
            </ul>
            <div>
              <button type="button" onClick={restoreProgressBackup}>Restore these 12 checkmarks</button>
              <button type="button" onClick={() => { setPendingBackup(null); setNotice("Backup restore cancelled. Your study progress was not changed."); }}>Cancel restore</button>
            </div>
          </div>
        )}
        <p role="status" aria-live="polite">{notice}</p>
      </section>
      <div className="v150-study-tracks" role="group" aria-label="Choose a study course">
        {STUDENT_TRACKS.map(item => (
          <button key={item.id} type="button" className={track === item.id ? "selected" : ""}
            aria-pressed={track === item.id} onClick={() => changeTrack(item.id)}>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>

      <StudyFocusTimer active={isPageActive} />

      <section className="v156-course-overview" aria-label="Independent course progress">
        <h3>Your four separate study progress bars</h3>
        <p>These show self-ticked practice steps only, never grades, rank or religious merit.</p>
        <div className="v156-course-bars">{STUDENT_TRACKS.map(item=>{
          const done=courses[item.id].completed.filter(Boolean).length;
          return <div className="v156-course-bar" key={item.id}>
            <div className="v156-course-bar-heading"><strong>{item.title}</strong><span>{done} of {item.tasks.length}</span></div>
            <div role="progressbar" className="v156-course-track" aria-label={`${item.title} personal practice progress`} aria-valuenow={done} aria-valuemin={0} aria-valuemax={item.tasks.length}>
              <div style={{width:`${100*done/item.tasks.length}%`}}/>
            </div>
          </div>;
        })}</div>
      </section>
      <section className="v167-learning-journey" aria-labelledby="v167-learning-journey-title">
        <div className="v167-learning-journey-heading">
          <div>
            <p className="full-page-kicker">YOUR LEARNING ROUTE</p>
            <h3 id="v167-learning-journey-title">{selected.title}: a guided route</h3>
            <p>A flexible sequence of study habits, not an official syllabus, fixed timetable or qualification. Work through it with your teacher.</p>
          </div>
          <span className="v167-journey-count" role="status" aria-live="polite">{journeyCompleted.filter(Boolean).length} of {journey.length} stages</span>
        </div>
        <div className="v167-journey-progress" role="progressbar" aria-label={`${selected.title} personal learning route progress`} aria-valuenow={journeyCompleted.filter(Boolean).length} aria-valuemin={0} aria-valuemax={journey.length}>
          <span style={{width:`${100*journeyCompleted.filter(Boolean).length/journey.length}%`}} />
        </div>
        <ol className="v167-journey-stages">
          {journey.map((stage,index)=>(
            <li key={stage.id} className={journeyCompleted[index] ? "is-complete" : index===nextJourneyIndex ? "is-current" : ""}>
              <div className="v167-journey-stage-top">
                <span className="v167-journey-stage-number">{journeyCompleted[index] ? "✓" : index+1}</span>
                <span className="v167-journey-stage-status">{journeyCompleted[index] ? "Ticked by you" : index===nextJourneyIndex ? "Suggested next stage" : "Later stage"}</span>
              </div>
              <h4>{stage.title}</h4>
              <p>{stage.purpose}</p>
              <p><strong>Try:</strong> {stage.activity}</p>
              <p><strong>Check with your teacher:</strong> {stage.checkpoint}</p>
              <label className="v167-journey-check">
                <input type="checkbox" checked={journeyCompleted[index]} onChange={event=>updateCourse("journeyCompleted",previous=>previous.map((done,i)=>i===index?event.target.checked:done))} />
                <span>I've worked through this stage</span>
              </label>
            </li>
          ))}
        </ol>
        <div className="v167-journey-actions">
          <p>{nextJourneyIndex===-1 ? "You've ticked every stage. Review the route with your teacher before choosing what to study next." : `Suggested focus: ${journey[nextJourneyIndex].title}`}</p>
          <button type="button" onClick={()=>updateCourse("journeyCompleted",journey.map((_,i)=>nextJourneyIndex===-1?false:(journeyCompleted[i]||i===nextJourneyIndex)))}>
            {nextJourneyIndex===-1 ? "Reset learning route" : "Mark suggested stage complete"}
          </button>
        </div>
        <p className="v167-journey-privacy">This route is temporary page-session progress. It is not included in the optional saved course checkmarks, sent to AI or uploaded.</p>
      </section>
      <section className="v168-topic-workbench" aria-labelledby="v168-topic-workbench-title">
        <div className="v168-topic-heading">
          <div>
            <p className="full-page-kicker">TOPIC WORKBENCH</p>
            <h3 id="v168-topic-workbench-title">Study one topic properly</h3>
            <p>Choose a study guide for this learning route. These guides help you work with assigned material; they are not lessons, rulings or an official syllabus.</p>
          </div>
          <label htmlFor="v168-topic-select">Study topic
            <select id="v168-topic-select" value={selectedTopicGuide.id} onChange={event=>setTopicGuideId(event.target.value)}>
              {topicGuides.map(guide=><option key={guide.id} value={guide.id}>{guide.title}</option>)}
            </select>
          </label>
        </div>
        <article className="v168-topic-card" aria-live="polite">
          <div className="v168-topic-card-heading">
            <div>
              <p className="v168-topic-position">Guide {topicNavigation.position} of {topicNavigation.total} · suggested browsing order</p>
              <h4>{selectedTopicGuide.title}</h4>
            </div>
            <div className="v168-topic-navigation" aria-label="Browse study guides">
              <button type="button" disabled={!topicNavigation.previous}
                onClick={()=>topicNavigation.previous && setTopicGuideId(topicNavigation.previous.id)}
                aria-label="Previous study guide">Previous</button>
              <button type="button" disabled={!topicNavigation.next}
                onClick={()=>topicNavigation.next && setTopicGuideId(topicNavigation.next.id)}
                aria-label="Next study guide">Next</button>
            </div>
          </div>
          <p className="v168-topic-outcome">{selectedTopicGuide.outcome}</p>
          <div className="v171-guide-practice-heading">
            <h5>Work through it</h5>
            <p role="status" aria-live="polite">{selectedGuideChecks.filter(Boolean).length} of 3 steps completed in this session</p>
          </div>
          <ol className="v171-guide-practice-steps">{selectedTopicGuide.steps.map((step,index)=>(
            <li key={index}>
              <label>
                <input type="checkbox" checked={selectedGuideChecks[index]} onChange={event=>updateCourse("topicGuideChecks",previous=>({...previous,[selectedTopicGuide.id]:selectedTopicGuide.steps.map((_,stepIndex)=>stepIndex===index?event.target.checked:(previous[selectedTopicGuide.id]?.[stepIndex]??false))}))} />
                <span>{step}</span>
              </label>
            </li>
          ))}</ol>
          {selectedGuideChecks.some(Boolean) && <button type="button" onClick={()=>updateCourse("topicGuideChecks",previous=>({...previous,[selectedTopicGuide.id]:[false,false,false]}))}>Reset this guide checklist</button>}
          <div className="v168-topic-teacher">
            <strong>Question for your teacher</strong>
            <p>{selectedTopicGuide.teacherQuestion}</p>
          </div>
          <p className="v168-topic-boundary"><strong>Source boundary:</strong> {selectedTopicGuide.sourceBoundary}</p>
          <button type="button" onClick={()=>onPrepareChat(selectedTopicGuide.chatPrompt)}>Prepare this topic in Ask Zakaria AI <span aria-hidden="true">→</span></button>
          <p className="v168-topic-privacy">Guide checkmarks stay in this open session only. They are not saved, uploaded or sent to AI. Only the fixed study prompt is prepared; review it in chat before deciding whether to send it.</p>
        </article>
      </section>
      <section className="v167-study-resources" aria-labelledby="v167-study-resources-title">
        <p className="full-page-kicker">CONNECTED STUDY TOOLS</p>
        <h3 id="v167-study-resources-title">Continue with a relevant tool</h3>
        <p>These are existing pages inside Zakaria AI. Use them alongside your teacher's assigned material; they do not replace lessons or scholarly guidance.</p>
        <div className="v167-study-resource-grid">
          {resources.map(resource=>(
            <article key={resource.route}>
              <h4>{resource.title}</h4>
              <p>{resource.description}</p>
              <button type="button" onClick={()=>onNavigate(resource.route)}>Open {resource.title}<span aria-hidden="true"> →</span></button>
            </article>
          ))}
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
          <div className="v158-next-step" aria-live="polite">
            {nextTaskIndex >= 0 ? (
              <>
                <p className="full-page-kicker">NEXT STEP</p>
                <p>{selected.tasks[nextTaskIndex]}</p>
              </>
            ) : (
              <>
                <p className="full-page-kicker">SESSION CHECKLIST COMPLETE</p>
                <p>All three suggested practice steps are ticked. This is your personal checklist, not an assessment.</p>
              </>
            )}
            <button type="button" onClick={() => {
              if (nextTaskIndex >= 0) {
                setCompleted(previous => previous.map((done, index) => index === nextTaskIndex ? true : done));
              } else {
                setCompleted([false, false, false]);
              }
              setNotice("");
            }}>{nextTaskIndex >= 0 ? "Mark next step complete" : "Reset practice steps"}</button>
          </div>
          <p className="v150-study-progress" role="status">{completed.filter(Boolean).length} of {selected.tasks.length} practice steps ticked — no streaks or ranking.</p>
          {track === "hifz" ? (
            <fieldset className="v158-hifz-portions">
              <legend className="v150-study-label">Optional Hifz portion reminders</legend>
              <p className="v150-study-hint">Keep track of the portions your teacher assigned. These are private to this open page.</p>
              <label className="v150-study-label" htmlFor="v158-hifz-sabaq">Sabaq · new portion</label>
              <input id="v158-hifz-sabaq" type="text" value={hifzPortions.sabaq} maxLength={90} autoComplete="off"
                onChange={event=>setHifzPortion("sabaq",event.target.value)} placeholder="Teacher-assigned new portion" />
              <label className="v150-study-label" htmlFor="v158-hifz-sabqi">Sabqi · recent revision</label>
              <input id="v158-hifz-sabqi" type="text" value={hifzPortions.sabqi} maxLength={90} autoComplete="off"
                onChange={event=>setHifzPortion("sabqi",event.target.value)} placeholder="Recent portions to revisit" />
              <label className="v150-study-label" htmlFor="v158-hifz-manzil">Manzil · older revision</label>
              <input id="v158-hifz-manzil" type="text" value={hifzPortions.manzil} maxLength={90} autoComplete="off"
                onChange={event=>setHifzPortion("manzil",event.target.value)} placeholder="Older portions to revise" />
            </fieldset>
          ) : (
            <>
              <label className="v150-study-label" htmlFor="v150-study-reference">Optional lesson reminder</label>
              <input id="v150-study-reference" type="text" value={reference}
                onChange={event => { setReference(event.target.value); setNotice(""); }}
                maxLength={90} autoComplete="off" placeholder="e.g. teacher-assigned lesson or topic" />
            </>
          )}
          <p className="v150-study-hint">Reminders stay in this open page only. They are not added to AI questions, saved to browser storage or uploaded.</p>
          <button type="button" className="v150-reset-btn" onClick={() => {
            setCompleted([false, false, false]);
            updateCourse("journeyCompleted", journey.map(() => false));
            updateCourse("topicGuideChecks", {});
            setReference("");
            updateCourse("hifzPortions",{sabaq:"",sabqi:"",manzil:""});
            restartReview();
            updateCourse("recallQuestionDraft","");
            updateCourse("recallAnswerDraft","");
            updateCourse("recallCard",null);
            updateCourse("recallRevealed",false);
            setNotice("Session checklist, learning route, portion reminders, self-review and recall card cleared.");
          }}>Clear this session</button>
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
          <section className="v172-active-recall" aria-labelledby="v172-active-recall-title">
            <h4 id="v172-active-recall-title">Build your own recall card</h4>
            <p>Write a question and answer from your teacher-assigned material, then test yourself before revealing the answer. Zakaria AI does not verify the content.</p>
            <label htmlFor="v172-recall-question">Your question</label>
            <input id="v172-recall-question" type="text" required maxLength={160} autoComplete="off" aria-describedby="v172-recall-privacy" value={recallQuestionDraft} onChange={event=>updateCourse("recallQuestionDraft",event.target.value)} placeholder="What do I need to remember?" />
            <span className="v172-recall-count" aria-live="polite">{recallQuestionDraft.length} / 160 characters</span>
            <label htmlFor="v172-recall-answer">Your answer</label>
            <textarea id="v172-recall-answer" required maxLength={600} rows={4} aria-describedby="v172-recall-privacy" value={recallAnswerDraft} onChange={event=>updateCourse("recallAnswerDraft",event.target.value)} placeholder="Write the answer from your assigned source or lesson..." />
            <span className="v172-recall-count" aria-live="polite">{recallAnswerDraft.length} / 600 characters</span>
            <button type="button" disabled={!recallQuestionDraft.trim()||!recallAnswerDraft.trim()} onClick={()=>{updateCourse("recallCard",{question:recallQuestionDraft.trim(),answer:recallAnswerDraft.trim()});updateCourse("recallQuestionDraft","");updateCourse("recallAnswerDraft","");updateCourse("recallRevealed",false);}}>{recallCard?"Replace current card":"Save card for this session"}</button>
            {recallCard && <div className="v172-recall-card" aria-live="polite">
              <p className="full-page-kicker">YOUR RECALL CARD</p>
              <p className="v172-recall-question">{recallCard.question}</p>
              <button type="button" aria-expanded={recallRevealed} onClick={()=>updateCourse("recallRevealed",!recallRevealed)}>{recallRevealed?"Hide answer":"Reveal answer"}</button>
              {recallRevealed && <p className="v172-recall-answer">{recallCard.answer}</p>}
              <button type="button" className="v172-recall-clear" onClick={()=>{updateCourse("recallCard",null);updateCourse("recallRevealed",false);}}>Delete this card</button>
            </div>}
            <p id="v172-recall-privacy" className="v150-study-hint">Question and answer stay in this open session only. They are not saved to your browser, included in backups, uploaded or sent to AI. Clear this session or leave the page to erase them. Saving another card replaces the current one.</p>
          </section>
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
