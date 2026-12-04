/** v156: requirements for isolated, ephemeral React study state; no external calls. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=(name)=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const app=read("src/App.tsx");
const student=read("src/components/StudentStudyHub.tsx");
const css=read("src/styles/v154-consolidation.css");
const older=read("scripts/smoke-v150-student-hub.mjs");
const tests=[];
const check=(name,run)=>tests.push({name,run});
check("study hub still renders on its own route",()=>assert.match(app,/className="v155-study-preserved" hidden=\{activeSection !== "learning-goals"\}/));
check("account identity resets private study and manual Salah settings",()=>{assert.match(app,/<StudentStudyHub key=\{authSession\?\.user\.id \?\? "guest"\}/);assert.match(app,/<ManualSalahReminders key=\{authSession\?\.user\.id \?\? "guest"\}/);});
check("four independent memory-only course records",()=>assert.match(student,/hifz:emptyCourse\("hifz"\),alim:emptyCourse\("alim"\),sanatayn:emptyCourse\("sanatayn"\),foundations:emptyCourse\("foundations"\)/));
check("active course selects its own state",()=>assert.match(student,/cardDecisions,reviewFinished\}=courses\[track\]/));
check("checkbox update targets only selected course",()=>assert.match(student,/setCourses\(previous=>\{/));
check("track switch has no clearing side effect",()=>{const s=student.slice(student.indexOf("const changeTrack="),student.indexOf("const markCard ="));assert.match(s,/setTrack\(next\)/);assert.doesNotMatch(s,/setCourses|setCompleted|setReference|setCardDecisions|setReviewFinished/);});
check("session clear resets active course reminders and review without affecting other tracks",()=>{assert.match(student,/setCompleted\(\[false, false, false\]\)/);assert.match(student,/setReference\(""\)/);assert.match(student,/updateCourse\("hifzPortions",\{sabaq:"",sabqi:"",manzil:""\}\)/);assert.match(student,/restartReview\(\)/);});
check("page exit clears session state without wiping explicitly saved checkmarks",()=>{assert.match(student,/attachPrivatePageLifecycle\(window,\(\)=>\{/);assert.match(student,/leavingRef.current=true/);assert.match(student,/setCourses\(initialCourses\(\)\)/);assert.match(student,/if \(!saveCheckmarks \|\| leavingRef.current \|\| crossTabPausedRef.current\) return;/);});
check("four accessible progressbars are source driven",()=>{assert.match(student,/STUDENT_TRACKS\.map\(item=>/);assert.match(student,/role="progressbar"/);assert.match(student,/aria-valuenow=\{done\}/);});
check("no direct storage or network calls from student view",()=>assert.doesNotMatch(student,/localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|MediaRecorder/));
check("mobile indicators and forest theme supported",()=>{assert.match(css,/\.v156-course-bars\{grid-template-columns:1fr\}/);assert.match(css,/data-zakaria-theme="forest".*v156-course-overview/);});
check("older student regression updated rather than skipped",()=>{assert.match(older,/course switch preserves per-course checklist and reminder/);assert.match(older,/Student Study Hub is a real populated dedicated existing route/);});
let n=0;for(const t of tests){t.run();console.log("PASS v156 "+(++n)+": "+t.name)}
console.log("v156 course isolation: "+n+"/"+tests.length+" passed. No user data sent, saved, or graded.");
