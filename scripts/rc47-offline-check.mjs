/** Dependency-free isolated acceptance; never a substitute for React/browser CI. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {canonicalReference as ref,validateEntry,updateDossier,removeDossier,summarizeDossier,exportDossier} from "../src/features/rc47/reviewDossier.mjs";
const raw=readFileSync(new URL("../src/zakaria-ai/quran/surahs.ts",import.meta.url),"utf8");
const rowsMeta=[...raw.matchAll(/number: (\d+), name: "[^"]+", englishName: "[^"]+", englishNameTranslation: "[^"]+", numberOfAyahs: (\d+)/g)].map(m=>[+m[1],+m[2]]);
assert.equal(rowsMeta.length,114);assert.ok(rowsMeta.every(([number],i)=>number===i+1));const counts=rowsMeta.map(r=>r[1]);
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++},reject=fn=>{assert.throws(fn);n++};
for(let s=1;s<=114;s++){for(let a=1;a<=counts[s-1];a++){eq(ref(`${s}:${a}`),{surah:s,first:a,last:a,label:`${s}:${a}`,url:`https://quran.com/${s}/${a}`});eq(ref(`${s} : ${a}`).first,a);}eq(ref(`${s}:1-${counts[s-1]}`).last,counts[s-1]);reject(()=>ref(`${s}:${counts[s-1]+1}`));}
for(const bad of ['0:1','115:1','1:0','1:8','1:7-1','1 1:1','1:1 2','1:1:2','https://quran.com/1','1:1\u202e','1:1<script>'])reject(()=>ref(bad));eq(ref('٢:٢٥٥').label,'2:255');eq(ref('۱:۱-۷').label,'1:1-7');
const entry={kind:'quran',claim:'Test claim',notes:'',source:'',question:'Ask reviewer',reference:'1:1-7',checks:[true,false,true,false]};let rows=[];
for(let i=0;i<12;i++){let before=JSON.stringify(rows);let next=updateDossier(rows,{...entry,claim:'Item '+i});eq(next.length,i+1);eq(JSON.stringify(rows),before);rows=next;}
reject(()=>updateDossier(rows,entry));eq(summarizeDossier(rows),{items:12,checks:24,totalChecks:48,questions:12,linkedReferences:12});eq(updateDossier(rows,{...entry,claim:'Edited'},3)[3].claim,'Edited');eq(rows[3].claim,'Item 3');eq(removeDossier(rows,3).length,11);eq(exportDossier(rows).includes('UNVERIFIED personal notes'),true);reject(()=>exportDossier([]));
for(const bad of [{...entry,claim:''},{...entry,claim:'x'.repeat(1001)},{...entry,kind:'hadith'},{...entry,checks:[true]},{...entry,notes:'\u0000'},{...entry,reference:'1:8'},null])reject(()=>validateEntry(bad));
for(const kind of ['hadith','fiqh','other'])eq(validateEntry({...entry,kind,reference:''}).reference,'');
console.log('PASS',n,'isolated assertions; metadata verse count:',counts.reduce((a,b)=>a+b,0));
