import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildFollowUp} from "../src/features/rc58/portfolioTools.mjs";
import {validateEntries} from "../src/features/rc55/portfolio.mjs";
import {canonicalReference} from "../src/features/rc47/reviewDossier.mjs";
const metadata=readFileSync(new URL("../src/zakaria-ai/quran/surahs.ts",import.meta.url),"utf8");
const bounds=new Map(Array.from(metadata.matchAll(/\{ number: (\d+),[^\n]+?numberOfAyahs: (\d+),/g),m=>[Number(m[1]),Number(m[2])]));
assert.equal(bounds.size,114);
const resolve=t=>{if(t.course==="hifz"){if(t.end>bounds.get(t.surah)||!canonicalReference(t.surah+":"+t.start+"-"+t.end))throw Error("Invalid range");return {items:Array.from({length:t.end-t.start+1},(_,i)=>t.surah+":"+(t.start+i))}}return {items:["Task 1","Task 2","Task 3"]}};
const marks=["teacher","repeat","prompted","unreviewed","independent"];
const entry=(s,a,b,stage,mark)=>({target:{course:"hifz",surah:s,start:a,end:b,stage},marks:Array(b-a+1).fill(mark)});
let checks=0;const ck=(v,m)=>{assert.ok(v,m);checks++};
for(const [s,n] of bounds)for(const m of marks){const e=entry(s,1,Math.min(n,30),"Sabaq",m);for(const budget of [5,30,120]){const p=buildFollowUp([e],resolve,validateEntries,budget);ck(p.unique===e.marks.length,"unique");ck(p.plannedMinutes<=budget,"budget");ck(p.teacher.length+(m==="independent"?e.marks.length:0)+p.scheduled.length+p.remaining.length===e.marks.length,"conservation")}}
for(const a of marks)for(const b of marks){const p=buildFollowUp([entry(1,1,3,"Sabaq",a),entry(1,2,4,"Manzil",b)],resolve,validateEntries,15);ck(p.unique===4&&p.observations===6,"overlap");const item=[...p.teacher,...p.scheduled,...p.remaining].find(x=>x.id==="hifz:1:2");ck(a==="independent"&&b==="independent"?!item:item?.mark===marks[Math.min(marks.indexOf(a),marks.indexOf(b))],"priority");if(item)ck(item.stages.length===2&&item.observations===2,"metadata")}
for(const budget of [0,4,121,NaN,7]){assert.throws(()=>buildFollowUp([],resolve,validateEntries,budget));checks++}
for(const c of ["alim","sanatayn","naazirah","arabic"]){const p=buildFollowUp([{target:{course:c},marks:["teacher","repeat","prompted"]}],resolve,validateEntries,5);ck(p.teacher.length===1&&p.scheduled.length===1&&p.remaining.length===1,"course planning")}
console.log(JSON.stringify({checks,node:process.version,metadata:bounds.size}));
