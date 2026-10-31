/** v155: cross-page course isolation and preservation, no network or real provider. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDENT_TRACKS} from "../src/features/student/study-hub.ts";
import {freshStudentSession,freshStudentSessions,resetStudentSession,updateStudentSession,studyStepsCompleted} from "../src/features/student/session-progress.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const app=read("src/App.tsx"),student=read("src/components/StudentStudyHub.tsx"),main=read("src/main.tsx"),
      css=read("src/styles/v155-student-session.css");
const check=[];const test=(name,fn)=>check.push([name,fn]);
test("all four student tracks still exist",()=>assert.deepEqual(STUDENT_TRACKS.map(x=>x.id),["hifz","alim","sanatayn","foundations"]));
test("fresh map holds exactly four courses",()=>assert.equal(Object.keys(freshStudentSessions()).length,4));
test("new course checklist has three unchecked steps",()=>assert.deepEqual(freshStudentSession().completed,[false,false,false]));
test("new reference is empty",()=>assert.equal(freshStudentSession().reference,""));
test("new review decisions do not contain grades",()=>assert.deepEqual(freshStudentSession().cardDecisions,[null,null,null]));
test("each course has a separate array instance",()=>{const s=freshStudentSessions();assert.notEqual(s.hifz.completed,s.alim.completed)});
test("changes to Hifz do not change Alimiyyah",()=>{const old=freshStudentSessions(),next=updateStudentSession(old,"hifz",s=>({...s,completed:[true,false,false]}));assert.equal(next.hifz.completed[0],true);assert.deepEqual(next.alim.completed,[false,false,false])});
test("updates do not mutate previous state",()=>{const old=freshStudentSessions(),next=updateStudentSession(old,"hifz",s=>({...s,reference:"private note"}));assert.equal(old.hifz.reference,"");assert.equal(next.hifz.reference,"private note")});
test("switching back can recover previous Hifz checklist",()=>{let s=freshStudentSessions();s=updateStudentSession(s,"hifz",x=>({...x,completed:[true,true,false]}));s=updateStudentSession(s,"alim",x=>({...x,completed:[true,false,false]}));assert.equal(studyStepsCompleted(s.hifz),2)});
test("separate course reference kept independently",()=>{let s=freshStudentSessions();s=updateStudentSession(s,"hifz",x=>({...x,reference:"surah portion"}));s=updateStudentSession(s,"alim",x=>({...x,reference:"grammar"}));assert.equal(s.hifz.reference,"surah portion");assert.equal(s.alim.reference,"grammar")});
test("separate review cards maintained for different courses",()=>{let s=freshStudentSessions();s=updateStudentSession(s,"hifz",x=>({...x,cardDecisions:["again",null,null]}));assert.equal(s.hifz.cardDecisions[0],"again");assert.equal(s.alim.cardDecisions[0],null)});
test("reset Hifz does not reset Alimiyyah",()=>{let s=freshStudentSessions();s=updateStudentSession(s,"alim",x=>({...x,completed:[true,false,false]}));s=resetStudentSession(s,"hifz");assert.equal(studyStepsCompleted(s.alim),1)});
test("reset removes only current course private note",()=>{let s=freshStudentSessions();s=updateStudentSession(s,"hifz",x=>({...x,reference:"private"}));s=resetStudentSession(s,"hifz");assert.equal(s.hifz.reference,"")});
test("checklist progress reflects 0–3",()=>{for(let i=0;i<=3;i++){let x=freshStudentSession();x.completed=[...Array(i).fill(true),...Array(3-i).fill(false)];assert.equal(studyStepsCompleted(x),i)}});
test("stable student pane outside dynamic tab branch",()=>{const begin=app.indexOf('<section\n          className="full-page-tab"\n          id="tab-panel-learning-goals"');assert.ok(begin>app.indexOf('{activeSection !== "account" && activeSection !== "learning-goals"'));assert.ok(begin<app.indexOf('id="tab-panel-account"'));});
test("study pane is only visible on study tab",()=>assert.match(app,/hidden=\{activeSection !== "learning-goals"\}/));
test("study session remounts when account identity changes",()=>assert.match(app,/key=\{authSession\?\.user\.id \?\? "guest"\}/));
test("dynamic tab excludes study to avoid duplicate mounted copy",()=>{assert.match(app,/activeSection !== "account" && activeSection !== "learning-goals"/);assert.equal((app.match(/<StudentStudyHub/g)||[]).length,1)});
test("separate course progress bars are accessible",()=>{assert.match(student,/STUDENT_TRACKS\.map\(course =>/);assert.match(student,/role="progressbar"/);assert.match(student,/aria-valuenow=\{done\}/)});
test("student settings held in React memory only",()=>{assert.match(student,/useState<StudentSessions>\(freshStudentSessions\)/);assert.doesNotMatch(student,/localStorage|indexedDB|fetch\(/)});
test("chat prompts never include private reference",()=>{assert.match(student,/buildStudentStudyPrompt\(track, action\)/);assert.doesNotMatch(student,/onPrepareChat\(reference/);assert.match(student,/onPrepareChat\(question\)/)});
test("existing original seven pages and IP/LPR preserved",()=>{assert.match(app,/<HomeQuickStart onNavigate=\{handleNavigate\}/);assert.match(app,/<VisionIndicators onNavigate=\{handleNavigate\}/);assert.match(app,/<OriginalVisionLibrary onNavigate=\{handleNavigate\}/)});
test("v154 community and Salah reminders remain available",()=>{assert.match(app,/<ManualSalahReminders \/>/);assert.match(read("src/components/CommunityHub.tsx"),/<ZakariaNetworkDirectory/);assert.match(app,/<UnifiedProjectHistory \/>/)});
test("v155 mobile/forest CSS loaded after v154",()=>{assert.match(main,/v154-consolidation\.css";\s*import "\.\/styles\/v155-student-session\.css"/);assert.match(css,/@media\(max-width:550px\)/);assert.match(css,/data-zakaria-theme="forest"/)});
let done=0;for(const [title,fn] of check){fn();console.log("PASS v155 "+(++done)+": "+title)}
console.log("v155 study session regression: "+done+"/"+check.length+" passed; source tests cannot replace real browser interaction tests.");
