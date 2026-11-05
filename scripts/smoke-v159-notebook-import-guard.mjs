/** v159 account-switch race and notebook backup import safety tests. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mayApplyNotebookImport } from "../src/features/study-notebook/import-guard.ts";
const read = p => readFileSync(new URL("../"+p,import.meta.url),"utf8");
const app=read("src/App.tsx"),ui=read("src/components/StudyNotebook.tsx");
const id1="aaaaaaaa-1111-2222-3333-444444444444",id2="bbbbbbbb-1111-2222-3333-444444444444";
const tests=[];const test=(label,check)=>tests.push({label,check});
test("same guest session permits deliberate import",()=>{assert.equal(mayApplyNotebookImport(null,null),true);});
test("same authenticated account permits import",()=>{assert.equal(mayApplyNotebookImport(id1,id1),true);});
test("account A to account B refuses import",()=>{assert.equal(mayApplyNotebookImport(id1,id2),false);});
test("account B to account A refuses import",()=>{assert.equal(mayApplyNotebookImport(id2,id1),false);});
test("guest import refused after sign in",()=>{assert.equal(mayApplyNotebookImport(null,id1),false);});
test("authenticated import refused after sign out",()=>{assert.equal(mayApplyNotebookImport(id1,null),false);});
test("invalid missing account identity is never guest",()=>{assert.equal(mayApplyNotebookImport("",null),false);});
test("account ID matching is exact and does not alias across accounts",()=>{assert.equal(mayApplyNotebookImport(id1,id1.toUpperCase()),false);});
test("app rejects delayed import with current account identity",()=>{assert.match(app,/!mayApplyNotebookImport\(expectedAccountId, activeAccountIdRef\.current\)/);});
test("notebook receives account-bound props and distinct remount key",()=>{assert.match(app,/<StudyNotebook bookmarks=\{bookmarks\} key=\{authSession\?\.user\.id \?\? "guest"\} accountId=\{authSession\?\.user\.id \?\? null\}/);});
test("import records account identity before asynchronous file reading",()=>{assert.match(ui,/const expectedAccountId = accountId;[\s\S]*?await file\.text\(\)/);});
test("import checks account task epoch before merging",()=>{assert.match(ui,/if \(taskEpoch !== accountTaskEpochRef\.current\) return;[\s\S]*?onImport\(raw, expectedAccountId\)/);});
test("encrypted backup export checks epoch before creating file",()=>{assert.match(ui,/await encryptBackup\(raw, backupPassword, "study-notebook"\);\s*if \(taskEpoch !== accountTaskEpochRef\.current\) return;/);});
test("account switch cleanup invalidates running import and export tasks",()=>{assert.match(ui,/useEffect\(\(\) => \(\) => \{ accountTaskEpochRef\.current \+= 1; \}, \[accountId\]\)/);});
test("notebook workspace never claims encrypted browser storage",()=>{assert.match(ui,/neither is encrypted or synced/);});
let passed=0;for(const t of tests){t.check();console.log("PASS v159 "+(++passed)+": "+t.label)}
console.log("v159 account-bound notebook imports: "+passed+"/"+tests.length+" passed; static contracts and pure guard tests, not live authentication.");
