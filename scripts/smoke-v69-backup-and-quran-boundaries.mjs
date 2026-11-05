import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  addStudyBookmark, exportStudyBackup, parseStudyBackup, mergeStudyBackup,
  makeStudyBookmark, serializeStudyBookmarks, MAX_NOTEBOOK_BACKUP_BYTES,
  MAX_STUDY_BOOKMARKS, NOTEBOOK_BACKUP_FORMAT,
} from '../src/features/study-notebook/notebook.ts';
import { getSurahMeta } from '../src/zakaria-ai/quran/surahs.ts';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';

let count = 0;
function eq(a,b,label){ assert.deepEqual(a,b,label);count++; }
function ok(a,label){assert.ok(a,label);count++;}
function throws(f,label){assert.throws(f,undefined,label);count++;}
const t=1730000000000;
function msg(id){return {id,role:'assistant',status:'live',timestamp:t,content:`Islamic answer for ${id}`};}
function quran(surah,ayah){return {reference:`Surah ${surah}:${ayah}`,sourceUrl:`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/en.sahih`,sourceKind:'quran-translation',language:'English',translation:'Sahih International',retrievalProvider:'alquran.cloud',verificationScope:'retrieval-only'};}
const note=makeStudyBookmark(msg('a'),t);
const other=makeStudyBookmark(msg('b'),t+1);
const raw=exportStudyBackup([note,other],t);
const decoded=JSON.parse(raw);
eq(decoded.format,NOTEBOOK_BACKUP_FORMAT,'backup format');
eq(decoded.version,1,'backup schema');
eq(decoded.exportedAt,t,'date included');
eq(parseStudyBackup(raw),[note,other],'valid roundtrip');
eq(parseStudyBackup(exportStudyBackup([],t)),[],'empty valid backup');
ok(raw.includes('notebook.backup'),'identified backup');
ok(!raw.includes('password'),'does not silently add private passwords');
const merged=mergeStudyBackup([note],parseStudyBackup(raw));
eq(merged.items,[note,other],'merge appends new only');
eq(merged.added,1,'new count');
eq(merged.skippedDuplicates,1,'duplicates counted');
eq(merged.skippedCapacity,0,'capacity available');
eq(mergeStudyBackup([note,other],[note]).items,[note,other],'never overwrite');
const forged={...decoded,format:'not-zakaria-ai'};
throws(()=>parseStudyBackup(JSON.stringify(forged)),'reject wrong product');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,version:2})),'reject future schema');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,exportedAt:'yesterday'})),'reject forged timestamp');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,exportedAt:Infinity})),'reject Infinity timestamp');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:{not:'an array'}})),'reject nonarray');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[note,note]})),'reject duplicate note IDs');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...note,checkedByUser:'scholarly-certified'}]})),'reject forged check');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...note,addedAt:1e20}]})),'reject corrupted date');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...note,answer:''}]})),'reject blank note');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...note,source:{reference:'bad',sourceUrl:'javascript:alert(1)'}}]})),'reject script URLs');
throws(()=>parseStudyBackup('not json'),'reject non JSON');
throws(()=>parseStudyBackup('x'.repeat(MAX_NOTEBOOK_BACKUP_BYTES+1)),'reject size bombs');
throws(()=>parseStudyBackup(''),'reject empty');
throws(()=>exportStudyBackup([note],0),'reject negative backup time');
throws(()=>exportStudyBackup([note],Infinity),'reject nonfinite backup time');
const thirty=Array.from({length:MAX_STUDY_BOOKMARKS},(_,i)=>makeStudyBookmark(msg(`id-${i}`),t+i));
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[...thirty,other]})),'reject over-limit backup');
const over=mergeStudyBackup(thirty,[other]);
eq(over.added,0,'full notebook cannot import');
eq(over.skippedCapacity,1,'capacity skip documented');
eq(over.items.length,30,'keeps existing notes');
const safeSource=quran(2,255);
const sourced=makeStudyBookmark({...msg('sourced'),source:safeSource},t);
eq(parseStudyBackup(exportStudyBackup([sourced],t))[0].source.sourceUrl,safeSource.sourceUrl,'legitimate source bound');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...sourced,source:{...safeSource,sourceUrl:'https://evil.example/'}}]})),'reject forged domain');
throws(()=>parseStudyBackup(JSON.stringify({...decoded,items:[{...sourced,sourceReference:'Surah 9:2'}]})),'reject mismatched reference');
for (let surah=1; surah<=114; surah++) {
  const meta=getSurahMeta(surah);
  ok(meta && meta.numberOfAyahs>=3,`metadata ${surah}`);
  ok(parseChatSourceMeta(quran(surah,1)),`first verse of surah ${surah}`);
  ok(parseChatSourceMeta(quran(surah,meta.numberOfAyahs)),`last verse of surah ${surah}`);
  eq(parseChatSourceMeta(quran(surah,meta.numberOfAyahs+1)),undefined,`beyond chapter limit ${surah}`);
}
for (const [surah,ayah] of [[0,1],[115,1],[999,999],[1,0],[1,8],[2,287],[114,7]]) {
  eq(parseChatSourceMeta(quran(surah,ayah)),undefined,`nonexistent Quran ref ${surah}:${ayah}`);
}
for (const [surah,ayah] of [['001','1'],['1','001'],['2','0255'],['000','1']]) {
  eq(parseChatSourceMeta(quran(surah,ayah)),undefined,`noncanonical ref ${surah}:${ayah}`);
}
const app=fs.readFileSync('src/App.tsx','utf8');
const ui=fs.readFileSync('src/components/StudyNotebook.tsx','utf8');
const chat=fs.readFileSync('src/components/ChatSection.tsx','utf8');
ok(app.includes('mergeStudyBackup(notebookRef.current, imported)'),'import wired into live app');
ok(app.includes('window.addEventListener("storage", onStorage)'),'cross-tab sync wired');
ok(ui.includes('file.text()') && ui.includes('window.confirm('),'explicit consent before import');
ok(ui.includes('onImport(raw, expectedAccountId)') && ui.includes('Unencrypted backup (.json)') && ui.includes('Encrypt &amp; download backup'),'backups downloadable and restored');
ok(ui.includes('not encrypted') || ui.includes('unencrypted'),'backup privacy disclosure');
ok(chat.includes('!e.nativeEvent.isComposing'),'Enter respects IME composition');
console.log(`v69 notebook-backup/Quran-boundary checks passed: ${count}/${count}`);
