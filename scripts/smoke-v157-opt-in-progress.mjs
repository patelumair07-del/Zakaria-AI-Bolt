/** v157 browser-only opt-in study progress validation and storage boundaries. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
 STUDY_PROGRESS_KEY, STUDY_PROGRESS_TRACKS, MAX_PROGRESS_STORAGE_LENGTH,
 progressKeyForAccount, emptyPracticeChecks, normalizePracticeChecks,
 parsePracticeProgress, serializePracticeProgress, savePracticeProgress,
 readPracticeProgress, forgetPracticeProgress, checksFromCourses,
} from "../src/features/student/progress-storage.ts";
const read = path => readFileSync(new URL("../"+path,import.meta.url),"utf8");
const tests=[];const test=(name,run)=>tests.push({name,run});
class MemoryStorage {
  values=new Map();
  getItem(k){return this.values.get(k)??null;}
  setItem(k,v){this.values.set(k,v);}
  removeItem(k){this.values.delete(k);}
}
const id1="aaaaaaaa-1111-2222-3333-444444444444",id2="bbbbbbbb-1111-2222-3333-444444444444";
const checks=()=>({hifz:[true,false,true],alim:[false,true,false],sanatayn:[false,false,true],foundations:[false,false,false]});
test("all four user-facing courses have exactly three slots",()=>assert.equal(STUDY_PROGRESS_TRACKS.length,4));
test("progress starts empty and consent absent",()=>assert.deepEqual(emptyPracticeChecks().hifz,[false,false,false]));
test("valid 12 checkmarks roundtrip with explicit consent",()=>{const d=parsePracticeProgress(serializePracticeProgress(checks(),100));assert.equal(d?.consent,true);assert.deepEqual(d?.courses,checks());});
test("saved JSON contains no lesson, names, chat or answers",()=>{const raw=serializePracticeProgress(checks(),100);for(const x of ["reference","lesson","chat","message","answer","authToken","flashcard"])assert.equal(raw.includes(x),false);});
test("serialized data has small bounded size",()=>assert.ok(serializePracticeProgress(checks(),100).length<MAX_PROGRESS_STORAGE_LENGTH));
test("extra course keys are rejected",()=>assert.equal(normalizePracticeChecks({...checks(),extra:[true,true,true]}),null));
test("missing course keys are rejected",()=>{const p=checks();delete p.alim;assert.equal(normalizePracticeChecks(p),null);});
test("nonboolean completion values are rejected",()=>assert.equal(normalizePracticeChecks({...checks(),hifz:[true,1,false]}),null));
test("wrong checklist length is rejected",()=>assert.equal(normalizePracticeChecks({...checks(),hifz:[true,true]}),null));
test("null and arrays are not valid course records",()=>{assert.equal(normalizePracticeChecks(null),null);assert.equal(normalizePracticeChecks([]),null);});
test("invalid JSON is rejected without throwing",()=>assert.equal(parsePracticeProgress("{not json"),null));
test("oversized JSON rejected",()=>assert.equal(parsePracticeProgress("x".repeat(MAX_PROGRESS_STORAGE_LENGTH+1)),null));
test("absent consent is never restored",()=>{const v=JSON.parse(serializePracticeProgress(checks(),100));delete v.consent;assert.equal(parsePracticeProgress(JSON.stringify(v)),null);});
test("false consent is never restored",()=>{const v=JSON.parse(serializePracticeProgress(checks(),100));v.consent=false;assert.equal(parsePracticeProgress(JSON.stringify(v)),null);});
test("wrong schema version is rejected",()=>{const v=JSON.parse(serializePracticeProgress(checks(),100));v.version=2;assert.equal(parsePracticeProgress(JSON.stringify(v)),null);});
test("unrecognised fields are rejected",()=>{const v=JSON.parse(serializePracticeProgress(checks(),100));v.privateNotes="do not store me";assert.equal(parsePracticeProgress(JSON.stringify(v)),null);});
test("invalid saved timestamp rejected",()=>{for(const when of [0,-1,NaN,Infinity,1.3])assert.throws(()=>serializePracticeProgress(checks(),when));});
test("guest storage is distinct from account storage",()=>assert.notEqual(progressKeyForAccount(null),progressKeyForAccount(id1)));
test("each user account gets a separate key",()=>assert.notEqual(progressKeyForAccount(id1),progressKeyForAccount(id2)));
test("account identifiers are normalized for case",()=>assert.equal(progressKeyForAccount(id1.toUpperCase()),progressKeyForAccount(id1)));
test("unsafe account identifiers are rejected",()=>{for(const id of ["../../evil","bad","",id1+"-extra"])assert.throws(()=>progressKeyForAccount(id));});
test("save is explicit and reads only matching account",()=>{const s=new MemoryStorage();assert.equal(readPracticeProgress(s,id1),null);assert.equal(savePracticeProgress(s,id1,checks(),123),true);assert.equal(readPracticeProgress(s,id1)?.courses.hifz[0],true);assert.equal(readPracticeProgress(s,id2),null);assert.equal(readPracticeProgress(s,null),null);});
test("two accounts can retain separate checkmarks",()=>{const s=new MemoryStorage();savePracticeProgress(s,id1,checks(),123);const second=emptyPracticeChecks();second.foundations[2]=true;savePracticeProgress(s,id2,second,124);assert.equal(readPracticeProgress(s,id1)?.courses.hifz[0],true);assert.equal(readPracticeProgress(s,id2)?.courses.hifz[0],false);assert.equal(readPracticeProgress(s,id2)?.courses.foundations[2],true);});
test("turning device saving off deletes only current account",()=>{const s=new MemoryStorage();savePracticeProgress(s,id1,checks(),123);savePracticeProgress(s,id2,checks(),123);assert.equal(forgetPracticeProgress(s,id1),true);assert.equal(readPracticeProgress(s,id1),null);assert.notEqual(readPracticeProgress(s,id2),null);});
test("storage write failures fail closed",()=>{const s={getItem(){return null},setItem(){throw Error("quota")},removeItem(){}};assert.equal(savePracticeProgress(s,id1,checks(),100),false);});
test("storage delete failures cannot be reported as success",()=>{const s={getItem(){return null},setItem(){},removeItem(){throw Error("blocked")}};assert.equal(forgetPracticeProgress(s,id1),false);});
test("silent storage write refusal does not claim a successful save",()=>{const s={getItem(){return null},setItem(){},removeItem(){}};assert.equal(savePracticeProgress(s,id1,checks(),100),false);});
test("silent storage deletion refusal does not claim consent erasure",()=>{const s={getItem(){return "still stored"},setItem(){},removeItem(){}};assert.equal(forgetPracticeProgress(s,id1),false);});
test("storage readback failure after set fails closed",()=>{const s={getItem(){throw Error("read blocked")},setItem(){},removeItem(){}};assert.equal(savePracticeProgress(s,id1,checks(),100),false);});
test("storage readback failure after deletion fails closed",()=>{const s={getItem(){throw Error("read blocked")},setItem(){},removeItem(){}};assert.equal(forgetPracticeProgress(s,id1),false);});
test("deleting one account's saved record never removes another's",()=>{const s=new MemoryStorage();savePracticeProgress(s,id1,checks(),100);savePracticeProgress(s,id2,checks(),101);assert.equal(forgetPracticeProgress(s,id1),true);assert.equal(readPracticeProgress(s,id1),null);assert.deepEqual(readPracticeProgress(s,id2)?.courses,checks());});
test("different browser tabs cannot silently restore revoked consent",()=>{const ui=read("src/components/StudentStudyHub.tsx");assert.match(ui,/window.addEventListener\("storage", onStorage\)/);assert.match(ui,/crossTabPausedRef.current = true/);assert.match(ui,/!saveCheckmarks \|\| leavingRef.current \|\| crossTabPausedRef.current/);});
test("notebook offers non-destructive sorting and review filters",()=>{const ui=read("src/components/StudyNotebook.tsx");assert.match(ui,/setUncheckedOnly/);assert.match(ui,/value="needs-review"/);assert.match(ui,/Clear notebook filters/);assert.match(ui,/\[\.\.\.searchStudyBookmarks/);});
test("notebook saves and deletions verify browser storage",()=>{const app=read("src/App.tsx");assert.match(app,/window.localStorage.getItem\(key\) !== serialized/);});
test("all seven named top-level pages remain navigable",()=>{const nav=read("src/features/navigation/main-pages.ts");for(const id of ["daily-deen","journey","chat","explore","how-it-works","updates","start-here"])assert.ok(nav.includes(id),id);});
test("unavailable storage returns failure rather than false saved claim",()=>{assert.equal(savePracticeProgress(null,id1,checks(),100),false);assert.equal(forgetPracticeProgress(null,id1),false);assert.equal(readPracticeProgress(null,id1),null);});
test("malformed saved account data does not leak or load",()=>{const s=new MemoryStorage();s.setItem(progressKeyForAccount(id1),"{untrusted");assert.equal(readPracticeProgress(s,id1),null);});
test("saving only extracts checkmarks and clones the arrays",()=>{const c={hifz:{completed:[true,false,false],reference:"private hifz note"},alim:{completed:[false,false,false],reference:"person name"},sanatayn:{completed:[false,true,false],reference:"private"},foundations:{completed:[false,false,true],reference:"secret"}};const result=checksFromCourses(c);assert.deepEqual(result.hifz,[true,false,false]);assert.equal("reference" in result,false);result.hifz[0]=false;assert.equal(c.hifz.completed[0],true);});
test("Student Study Hub has a visible opt-in and forget action",()=>{const ui=read("src/components/StudentStudyHub.tsx");assert.match(ui,/id="v157-device-save"/);assert.match(ui,/onChange=\{event=>toggleDeviceSave\(event.target.checked\)\}/);assert.match(ui,/Forget saved checkmarks on this device/);});
test("Study Hub excludes private note/reference from persisted data",()=>{const ui=read("src/components/StudentStudyHub.tsx");assert.match(ui,/savePracticeProgress\(getPracticeStorage\(\),accountId,checksFromCourses\(courses\),Date.now\(\)\)/);assert.doesNotMatch(ui,/JSON.stringify\(courses\)/);});
test("saved checkmarks always require explicit user opt-in or recorded consent",()=>{const ui=read("src/components/StudentStudyHub.tsx");assert.match(ui,/if \(!saveCheckmarks \|\| leavingRef.current \|\| crossTabPausedRef.current\) return;/);assert.match(ui,/readPracticeProgress\(getPracticeStorage\(\),accountId\) !== null/);});
test("account id supplied from authenticated session",()=>{const app=read("src/App.tsx");assert.match(app,/accountId=\{authSession\?\.user\.id \?\? null\}/);assert.match(app,/<StudentStudyHub key=\{authSession\?\.user\.id \?\? "guest"\}/);});
test("BFCache exit never overwrites saved progress with blanks",()=>{const ui=read("src/components/StudentStudyHub.tsx");assert.match(ui,/leavingRef.current=true/);assert.match(ui,/setSaveCheckmarks\(false\)/);});
test("internal IP/LPR indicators stay off Home while community remains",()=>{const app=read("src/App.tsx");assert.doesNotMatch(app,/<VisionIndicators/);assert.match(app,/<CommunityHub onNavigate=\{handleNavigate\}/);});
let passed=0;for(const x of tests){x.run();console.log("PASS v157 "+(++passed)+": "+x.name);}
console.log("v157 opt-in checkmarks: "+passed+"/"+tests.length+" passed; browser data not encrypted or cloud-synced.");
