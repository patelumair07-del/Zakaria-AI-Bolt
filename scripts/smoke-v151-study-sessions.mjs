/**
 * v151 genuine deterministic study-session tests. These run offline and
 * exercise plan arithmetic and all 12 student cards, not provider simulators.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STUDENT_TRACKS } from "../src/features/student/study-hub.ts";
import {
  STUDY_DURATIONS, isStudyDuration, buildStudySession, getStudyReviewCards,
  nextReviewCardIndex,
} from "../src/features/student/study-session.ts";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source=read("src/features/student/study-session.ts");
const view=read("src/components/StudentStudyHub.tsx");
const app=read("src/App.tsx");
const entry=read("src/main.tsx");
const css=read("src/styles/v151-study-sessions.css");
const browser=read("scripts/smoke-built-browser.mjs");
let n=0;
function check(label,fn){fn();n++;console.log("PASS v151 "+n+": "+label);}

check("four supported session durations",()=>assert.deepEqual([...STUDY_DURATIONS],[15,30,45,60]));
check("untrusted duration values are rejected",()=>{
  for(const v of [0,1,-15,14,16,29,44,61,1.5,NaN,Infinity])assert.equal(isStudyDuration(v),false);
  for(const v of STUDY_DURATIONS)assert.equal(isStudyDuration(v),true);
});
check("every track and duration yields exactly three blocks",()=>{
  for(const track of STUDENT_TRACKS)for(const mins of STUDY_DURATIONS)assert.equal(buildStudySession(track.id,mins).length,3);
});
check("each session totals exactly the selected available time",()=>{
  for(const track of STUDENT_TRACKS)for(const mins of STUDY_DURATIONS){
    const total=buildStudySession(track.id,mins).reduce((s,block)=>s+block.minutes,0);
    assert.equal(total,mins,track.id);
  }
});
check("every task always has at least one minute",()=>{
  for(const track of STUDENT_TRACKS)for(const mins of STUDY_DURATIONS)assert.ok(buildStudySession(track.id,mins).every(x=>x.minutes>=1));
});
check("all original track-specific tasks are preserved in time plan",()=>{
  for(const t of STUDENT_TRACKS){
    assert.deepEqual(buildStudySession(t.id,30).map(x=>x.label),[...t.tasks]);
  }
});
check("Hifz dedicates at least half of time to older revision",()=>{
  for(const mins of STUDY_DURATIONS){const blocks=buildStudySession("hifz",mins);
    assert.ok(blocks[2].minutes>=mins/2);
  }
});
check("Hifz short and longer times produce coherent suggested blocks",()=>{
  assert.deepEqual(buildStudySession("hifz",15).map(x=>x.minutes),[3,3,9]);
  assert.deepEqual(buildStudySession("hifz",60).map(x=>x.minutes),[15,15,30]);
});
check("other courses divide their available time across study subjects",()=>{
  for(const t of STUDENT_TRACKS.filter(x=>x.id!=="hifz")){
    const blocks=buildStudySession(t.id,60);
    assert.deepEqual(blocks.map(x=>x.minutes),[20,19,21]);
  }
});
check("session builder fails closed for unsupported runtime duration",()=>{
  assert.throws(()=>buildStudySession("hifz",999),/Unsupported study duration/);
});
check("all four courses have three distinct review cards",()=>{
  for(const t of STUDENT_TRACKS){const c=getStudyReviewCards(t.id);assert.equal(c.length,3);assert.equal(new Set(c.map(x=>x.front)).size,3);}
});
check("original first flashcard remains first for each course",()=>{
  for(const t of STUDENT_TRACKS)assert.equal(getStudyReviewCards(t.id)[0],t.flashcard);
});
check("all 12 review cards have complete readable answers",()=>{
  for(const t of STUDENT_TRACKS)for(const c of getStudyReviewCards(t.id)){
    assert.ok(c.front.length>=25);assert.ok(c.back.length>=75);
  }
});
check("cards give no made-up Qur'an verses or Hadith quotations",()=>{
  for(const t of STUDENT_TRACKS)for(const c of getStudyReviewCards(t.id)){
    assert.doesNotMatch(c.back,/surah \d+:\d+|sahih al-bukhari \d+|the Prophet said:/i);
  }
});
check("teacher-led corrections and scholarly uncertainty are explicit",()=>{
  const cards=STUDENT_TRACKS.flatMap(t=>getStudyReviewCards(t.id));
  assert.ok(cards.filter(c=>/teacher|scholar|assigned|qualified/i.test(c.back)).length>=9);
});
check("card navigation steps through exactly three then wraps",()=>{
  assert.equal(nextReviewCardIndex(0,3),1);
  assert.equal(nextReviewCardIndex(1,3),2);
  assert.equal(nextReviewCardIndex(2,3),0);
});
check("malformed indices and totals cannot leak wrong review cards",()=>{
  for(const [i,total] of [[-1,3],[3,3],[0,0],[1.5,3],[0,2.5],[NaN,3]])assert.throws(()=>nextReviewCardIndex(i,total));
});
check("no session code uses tracking, fetch, localStorage or AI services",()=>{
  assert.doesNotMatch(source,/fetch\(|localStorage|sessionStorage|MediaRecorder|\bGroq\b|providerKey/);
});
check("new view offers four controlled, labelled radio duration choices",()=>{
  assert.match(view,/STUDY_DURATIONS\.map\(minutes =>/);
  assert.match(view,/name="study-duration"/);
  assert.match(view,/checked=\{duration === minutes\}/);
});
check("the visible practice plan renders computed block minutes",()=>{
  assert.match(view,/studyBlocks\.map\(\(block, index\) =>/);
  assert.match(view,/\{block\.minutes\} min suggested/);
});
check("flashcards render actual selected question and answer",()=>{
  assert.match(view,/\{currentCard\.front\}/);
  assert.match(view,/\{currentCard\.back\}/);
  assert.match(view,/Card \{cardIndex \+ 1\} of \{cards\.length\}/);
});
check("next card resets previous revealed answer",()=>{
  assert.match(view,/setCardIndex\(previous => nextReviewCardIndex\(previous, cards\.length\)\);\s*setFlashcardVisible\(false\)/);
});
check("review-later selection has an independent control",()=>{
  assert.match(view,/aria-pressed=\{reviewAgain\[cardIndex\]\}/);
  assert.match(view,/reviewAgain\.filter\(Boolean\)\.length/);
});
check("switching course clears previous review flags and flashcard",()=>{
  const part=view.slice(view.indexOf("const changeTrack"),view.indexOf("const prepare"));
  assert.match(part,/setReviewAgain\(\[false, false, false\]\)/);
  assert.match(part,/setCardIndex\(0\)/);
});
check("clear button resets duration, review and typed reminder",()=>{
  assert.match(view,/setCardIndex\(0\); setReviewAgain\(\[false, false, false\]\); setDuration\(30\)/);
  assert.ok(view.includes('setReference("")'));
});
check("pagehide and BFCache restore clear study state",()=>{
  assert.match(view,/attachPrivatePageLifecycle\(window,/);
  assert.ok(view.includes('setReference("")'));
  assert.match(view,/setReviewAgain\(\[false, false, false\]\)/);
});
check("student prompts still only prepare composer without auto-sending",()=>{
  assert.match(app,/setIncludeChatHistory\(false\)/);
  assert.match(view,/onPrepareChat\(question\)/);
  assert.doesNotMatch(view,/sendMessage\(|fetch\(/);
});
check("time and card additions are imported after older study CSS",()=>{
  assert.match(entry,/v150-students\.css";\s*import "\.\/styles\/v151-study-sessions\.css"/);
});
check("mobile has accessible compact time and card controls",()=>{
  assert.match(css,/@media\(max-width:410px\)/);
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.v151-card-actions button\{width:100%\}/);
});
check("dark reading theme preserves study labels and readable selected radios",()=>{
  assert.match(css,/data-zakaria-theme="forest"/);
  assert.match(css,/\.v151-duration-options label\.selected/);
});
check("real compiled browser runner includes study hub check",()=>{
  assert.match(browser,/verifyStudentStudyDom\(student\.stdout\)/);
});
check("no marks, forced streaks or teacher-impersonation claims",()=>{
  assert.match(view,/not grades, attendance records or a teacher/);
  assert.match(view,/Teacher first, AI second/);
});
console.log("v151 usable study sessions: "+n+"/"+n+" passed; local computations and privacy contracts only.");
