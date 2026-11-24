// Dependency-free isolated module check. Requires Node and a TypeScript compiler already installed.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const output=mkdtempSync(join(tmpdir(),"zakaria-core-"));
const files=["src/features/rc42/prayerView.ts","src/features/rc35/portablePrayers.ts","src/zakaria-ai/safety/clientClaimGuard.ts","src/features/rc42/dataInventory.ts","src/features/rc41/reviewPlan.ts"];
let count=0;function test(fn){fn();count++}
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
 for(const file of files){const bytes=readFileSync(join(root,file));const sha=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");console.log("SOURCE",sha,file)}
 console.log("PASS",count,"isolated core scenarios. Not a full application/browser test.");
}finally{rmSync(output,{recursive:true,force:true})}
