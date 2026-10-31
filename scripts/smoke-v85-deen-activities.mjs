import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { LEARNING_ACTIVITIES } from '../src/features/deen-activity-hub.ts';
import { validateActivitySnapshot, serialiseActivitySnapshot, parseActivitySnapshot, formatActivityScholarQuestion } from '../src/features/deen-activity-backup.ts';
import { encryptBackup, decryptBackup, isEncryptedBackup } from '../src/features/private-backup-crypto.ts';
import { createPrivateArchiveGuard } from '../src/features/private-archive-guard.ts';

if (!globalThis.crypto) globalThis.crypto = webcrypto;
let passed = 0;
const check = (cond, label) => { assert.ok(cond, label); passed++; };
const reject = (fn, label) => { assert.throws(fn, undefined, label); passed++; };
const rejectAsync = async (fn, label) => { await assert.rejects(fn, undefined, label); passed++; };
const generic = 'Write one practical next step for this topic, note what you need to check in a trustworthy source, and ask a qualified teacher when uncertain.';
check(LEARNING_ACTIVITIES.length === 50, '50 distinct activities');
check(new Set(LEARNING_ACTIVITIES.map(a => a.id)).size === 50, 'unique ids');
check(new Set(LEARNING_ACTIVITIES.map(a => a.guide)).size === 50, '50 unique instructions');
check(new Set(LEARNING_ACTIVITIES.map(a => a.category)).size === 5, 'five categories');
for (const [index, item] of LEARNING_ACTIVITIES.entries()) {
  check(item.id === `activity-${String(index+1).padStart(2,'0')}`, 'stable backup ID');
  check(item.guide !== generic && item.guide.length >= 110 && item.guide.length <= 360, 'specific instructional guide');
  check(!/\b(fatw[āa]|guaranteed reward|official mosque approval)\b/i.test(item.guide), 'no authority or reward promises');
}
const text = serialiseActivitySnapshot(['activity-50','activity-01'], {'activity-04':'private note','activity-01':'Arabic reflection'});
const result = parseActivitySnapshot(text);
check(result.completed.join(',') === 'activity-01,activity-50','canonical completion order');
check(result.notes['activity-04'] === 'private note','round trip note');
check(Object.getPrototypeOf(result.notes) === null,'null-prototype notes');
check(text.length <= 35000, 'bounded activity export');
const allDone = LEARNING_ACTIVITIES.map(a=>a.id);
check(parseActivitySnapshot(serialiseActivitySnapshot(allDone,Object.fromEntries(allDone.map(id=>[id,'x'.repeat(500)])))).completed.length === 50,'max valid ledger accepted');
for (const bad of [
  null, true, [], 6, 'string', {}, {version:2,completed:[],notes:{}},
  {version:1,completed:'activity-01',notes:{}},
  {version:1,completed:['activity-01','activity-01'],notes:{}},
  {version:1,completed:['activity-99'],notes:{}},
  {version:1,completed:[2],notes:{}},
  {version:1,completed:[],notes:{'activity-99':'forged'}},
  {version:1,completed:[],notes:{'activity-01':3}},
  {version:1,completed:[],notes:{'activity-01':'x'.repeat(501)}},
  {version:1,completed:[],notes:[]},
  {version:1,completed:[],notes:{},extra:'unexpected'},
  {version:1,completed:[],notes:{},isVerified:true},
  {version:1,completed:[...allDone,'activity-01'],notes:{}},
  {version:1,completed:[],notes:Object.fromEntries([...allDone.map(id=>[id,'a']),['activity-99','x']])},
]) reject(()=>validateActivitySnapshot(bad),'reject corrupted/forged snapshot');
for (const bad of ['', ' ', '{', '[1]', '{}', 'a'.repeat(35001)]) reject(()=>parseActivitySnapshot(bad),'reject invalid encrypted payload after decryption');
check(parseActivitySnapshot(serialiseActivitySnapshot([],{})).completed.length===0,'empty opt-in activity snapshot supported');
check(formatActivityScholarQuestion('activity-41','How should I ask?').includes('UNVERIFIED DRAFT'),'scholar draft clearly unverified');
check(formatActivityScholarQuestion('activity-41','How should I ask?').includes('How should I ask?'),'scholar draft captures note');
check(formatActivityScholarQuestion('activity-41','').includes('appreciate guidance'),'empty notes still useful');
check(formatActivityScholarQuestion('activity-41','test\u202eevil').includes('test evil'),'unsafe directional marks removed');
reject(()=>formatActivityScholarQuestion('activity-100',''),'unknown activity cannot appear in draft');
reject(()=>formatActivityScholarQuestion('activity-41','x'.repeat(501)),'oversized notes refused');
const guard=createPrivateArchiveGuard();
const t=guard.begin();
check(guard.isCurrent(t,true),'active operation');
check(!guard.isCurrent(t,false),'hidden operation denied');
guard.invalidate();
check(!guard.isCurrent(t,true),'old import invalidated');
const next=guard.begin();
check(guard.isCurrent(next,true),'new import allowed');
guard.dispose();
check(!guard.isCurrent(next,true),'disposed import denied');
const password='correct-very-long-password-2026';
const encrypted=await encryptBackup(text,password,'deen-activities');
check(isEncryptedBackup(encrypted),'encrypted backup recognisable');
check((await decryptBackup(encrypted,password,'deen-activities'))===text,'authenticated encryption round trip');
await rejectAsync(()=>decryptBackup(encrypted,'wrong-password-2026','deen-activities'),'wrong password fails closed');
await rejectAsync(()=>decryptBackup(encrypted,password,'salah-record'),'cross-purpose import refused');
await rejectAsync(()=>decryptBackup(encrypted,password,'study-notebook'),'study-notebook import refused');
await rejectAsync(()=>decryptBackup(encrypted,password,'saved-conversations'),'saved chats import refused');
const changed=JSON.parse(encrypted);
changed.purpose='salah-record';
await rejectAsync(()=>decryptBackup(JSON.stringify(changed),password,'salah-record'),'tampered purpose authenticated');
const source=readFileSync('src/components/DeenActivityHub.tsx','utf8');
const app=readFileSync('src/App.tsx','utf8');
check((app.match(/<DeenActivityHub\s*\/>/g)||[]).length===1,'mounted only once');
for (const requirement of ['encryptBackup(', 'decryptBackup(', 'parseActivitySnapshot(', 'serialiseActivitySnapshot(', 'createPrivateArchiveGuard(', 'visibilitychange', 'pagehide','window.confirm(', 'setDone(snapshot.completed)', 'setNotes(snapshot.notes)', 'disabled={backupBusy', 'type="file"','aria-live="polite"', 'Copy question for a qualified scholar']) check(source.includes(requirement),`UI feature ${requirement}`);
check(!source.includes('localStorage.setItem('),'notes never written unencrypted to localStorage');
check(!source.includes('fetch('),'no remote activity upload');
console.log(`v85 guided Deen activities and encrypted backup passed: ${passed}/${passed} assertions.`);
