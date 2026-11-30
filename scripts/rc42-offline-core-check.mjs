// Dependency-free isolated module check. Requires Node and a TypeScript compiler already installed.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {getEventListeners} from "node:events";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const output=mkdtempSync(join(tmpdir(),"zakaria-core-"));
const files=["src/features/rc42/prayerView.ts","src/features/rc35/portablePrayers.ts","src/zakaria-ai/safety/clientClaimGuard.ts","src/features/rc42/dataInventory.ts","src/features/rc41/reviewPlan.ts","src/features/rc42/dawahDrafts.ts","src/features/rc42/studyConflict.ts","src/features/rc32/legacyRecords.ts","src/zakaria-ai/provider/boundedJson.ts"];
let count=0;function test(fn){fn();count++}
async function asyncTest(fn){await fn();count++}
try{
 const compiler=spawnSync(process.env.TSC_BIN||"tsc",["--strict","--target","ES2020","--module","commonjs","--skipLibCheck","--rootDir","src","--outDir",output,...files],{cwd:root,stdio:"inherit"});
 if(compiler.error)throw compiler.error;if(compiler.status!==0)throw Error("Isolated module compilation failed.");
 const require=createRequire(join(output,"entry.cjs"));
 const p=require("./features/rc42/prayerView.js"),{prayerIdentity}=require("./features/rc35/portablePrayers.js"),g=require("./zakaria-ai/safety/clientClaimGuard.js"),v=require("./features/rc42/dataInventory.js"),r=require("./features/rc41/reviewPlan.js");
 for(let m=1;m<=12;m++)for(let d=1;d<=28;d++){
  const date="2026-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");
  const row={mosque:"Disposable A",date,times:[["06:00",""],["12:00","12:30"],["",""],["",""],["",""],["",""]]},other={...row,mosque:"Disposable B"};
  const record={version:1,format:"24",favorite:row.mosque,rows:[row,other]};
  test(()=>{const parsed=p.readPersonalPrayers(JSON.stringify(record));const rows=p.datedRows(parsed,date,"disposable a");assert.equal(rows.length,1);assert.equal(p.prayerView(rows[0],"12")[0].congregation,"—");assert.equal(p.prayerView(rows[0],"12")[1].congregation,"12:30 pm")});
  test(()=>{assert.deepEqual(p.removePrayerRow(record,prayerIdentity(row)).rows,[other]);assert.equal(record.rows.length,2);assert.deepEqual(p.prayerPreferences(record,"12",other.mosque).rows,record.rows)});
 }
 for(const prefix of ["Surah","Quran","Qur’an"])for(const separator of [":","."," verse "," ayah "])for(const digits of ["0123456789","٠١٢٣٤٥٦٧٨٩","۰۱۲۳۴۵۶۷۸۹"]){
  const cv=s=>s.replace(/\d/g,x=>digits[Number(x)]),text=prefix+" "+cv("2")+separator+cv("255");
  test(()=>assert.deepEqual(g.explicitClaimBlocks(text,"2:255"),[]));test(()=>assert.ok(g.explicitClaimBlocks(text,null).includes("unretrieved-reference")));test(()=>assert.ok(g.explicitClaimBlocks(text+"–"+cv("256"),"2:255").includes("unretrieved-reference")));
 }
 test(()=>assert.ok(g.explicitClaimBlocks('The Prophet said: "disposable fixture"',null).includes("unverified-narration")));
 test(()=>assert.ok(g.explicitClaimBlocks("Zakaria AI is endorsed by Zakaria Masjid",null).includes("endorsement")));
 test(()=>assert.deepEqual(g.explicitClaimBlocks("Zakaria AI is not endorsed by Zakaria Masjid",null),[]));
 for(let size=0;size<=30;size++)for(let daily=1;daily<=10;daily++){
  const selected=Array.from({length:size},(_,i)=>i+1);
  test(()=>{const plan={...r.blankReview("2026-11-24"),selected,daily};const cycle=r.rotation(plan,Math.max(1,Math.ceil(size/daily)));assert.deepEqual(cycle.flatMap(d=>d.juz),selected);assert.deepEqual(plan.reviewed,[])});
 }
 test(()=>{assert.equal(v.LOCAL_RECORDS.filter(x=>x.vault).length,7);assert.ok(v.readInventory({getItem:()=>"disposable-private-value"}).every(x=>x.presence==="present"));assert.ok(!JSON.stringify(v.readInventory({getItem:()=>"disposable-private-value"})).includes("disposable-private-value"))});
 test(()=>assert.ok(v.readInventory({getItem:()=>{throw Error("private failure")}}).every(x=>x.presence==="unavailable")));
 const d=require("./features/rc42/dawahDrafts.js"),c=require("./features/rc42/studyConflict.js"),l=require("./features/rc32/legacyRecords.js"),{readBoundedJson}=require("./zakaria-ai/provider/boundedJson.js");
 for(let bits=0;bits<128;bits++){
  const values=d.PACKING_ITEMS.map((_,i)=>!!(bits&(1<<i)));
  test(()=>{const text=d.packingDraft(values);values.forEach((checked,i)=>assert.ok(text.includes((checked?"[x] ":"[ ] ")+d.PACKING_ITEMS[i])));assert.ok(text.includes("no travel or participation is confirmed"))});
 }
 for(const topic of ["Topic","  Topic  ","x".repeat(120)])for(const questions of ["","Question","x".repeat(1200)])for(const actions of ["","Action","x".repeat(1200)])test(()=>{const text=d.agendaDraft(topic,questions,actions);assert.ok(text.includes("Topic: "+topic.trim()));assert.ok(text.includes("not an official agenda"))});
 for(const topic of [""," ","x".repeat(121)])test(()=>assert.throws(()=>d.agendaDraft(topic,"","")));
 for(const course of l.COURSES)for(let mask=0;mask<8;mask++)for(const minutes of l.MINUTES){
  const old=l.blankStudy(),latest={...old,done:old.done.map((_,i)=>!!(mask&(1<<i)))},draft={...old,mins:[minutes,15,15]};
  test(()=>{const rows=c.compareStudyConflict(course,JSON.stringify(old),JSON.stringify(latest),draft);assert.equal(rows.length,3);rows.forEach((row,i)=>{assert.equal(row.changedSaved,latest.done[i]);assert.equal(row.changedDraft,i===0&&minutes!==15);assert.equal(row.current.done,latest.done[i]);assert.equal(row.local.minutes,draft.mins[i])});assert.deepEqual(old,l.blankStudy())});
 }
 for(const raw of ["{bad","{}","null"])test(()=>assert.throws(()=>c.compareStudyConflict("hifz",null,raw,l.blankStudy())));
 test(()=>assert.throws(()=>c.compareStudyConflict("hifz"," ".repeat(1025),null,l.blankStudy()),/Oversized/));
 for(const value of ["hello","عربي","日本語","😀","\u0000","\"\\\n"]){
  const bytes=new TextEncoder().encode(JSON.stringify({value}));
  for(let split=1;split<=bytes.length;split++)await asyncTest(async()=>{const response=new Response(new ReadableStream({start(controller){for(let i=0;i<bytes.length;i+=split)controller.enqueue(bytes.slice(i,i+split));controller.close()}}));assert.deepEqual(await readBoundedJson(response,bytes.length,new AbortController().signal),{value})});
 }
 for(const content of ["not-json","","x".repeat(101)])await asyncTest(()=>assert.rejects(readBoundedJson(new Response(content),100,new AbortController().signal)));
 await asyncTest(()=>assert.rejects(readBoundedJson(new Response(Uint8Array.of(0xff)),100,new AbortController().signal)));
 await asyncTest(()=>assert.rejects(readBoundedJson(new Response("{}",{headers:{"Content-Length":"101"}}),100,new AbortController().signal)));
 await asyncTest(async()=>{let cancelled=false;const ctrl=new AbortController();const pending=readBoundedJson(new Response(new ReadableStream({cancel(){cancelled=true}})),100,ctrl.signal);ctrl.abort();await assert.rejects(pending,{name:"AbortError"});assert.equal(cancelled,true);assert.equal(getEventListeners(ctrl.signal,"abort").length,0)});
 await asyncTest(async()=>{const ctrl=new AbortController(),bytes=new TextEncoder().encode(JSON.stringify({value:"x".repeat(20000)}));const response=new Response(new ReadableStream({start(controller){for(const byte of bytes)controller.enqueue(Uint8Array.of(byte));controller.close()}}));assert.deepEqual(await readBoundedJson(response,bytes.length,ctrl.signal),{value:"x".repeat(20000)});assert.equal(getEventListeners(ctrl.signal,"abort").length,0)});
 for(const file of files){const bytes=readFileSync(join(root,file));const sha=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");console.log("SOURCE",sha,file)}
 console.log("PASS",count,"isolated core scenarios. Not a full application/browser test.");
}finally{rmSync(output,{recursive:true,force:true})}
