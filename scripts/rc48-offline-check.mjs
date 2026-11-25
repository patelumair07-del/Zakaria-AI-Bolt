import assert from "node:assert/strict";
import {parseRows,compareRows,coverage} from "../src/features/rc48/timetable.mjs";
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const reject=fn=>{assert.throws(fn);checks++};
const times=["05:30","06:00","12:30","13:00","15:00","15:30","17:00","17:10","19:00","19:30","",""];
const line=(mosque,date,values=times)=>[mosque,date,...values].join("\t");
let dates=0;
for(let y=2025;y<=2100;y++)for(let m=0;m<12;m++)for(let d=1;d<=new Date(Date.UTC(y,m+1,0)).getUTCDate();d++){
 const date=y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");
 const rows=parseRows(line("Synthetic mosque",date));const c=coverage(rows,"SYNTHETIC MOSQUE",date,1);
 eq(rows[0].date,date);eq(c.missing,0);eq(c.complete+c.partial,1);dates++;
}
const one=parseRows(line("Test mosque","2026-11-25"))[0],two=parseRows(line("Test mosque","2026-11-26"))[0];
const changed=parseRows(line("TEST MOSQUE","2026-11-25",times.map((v,i)=>i===1?"06:10":v)))[0];
const existing=[one],before=JSON.stringify(existing),p=compareRows(existing,[changed,two]);
eq(p.newCount,1);eq(p.conflictCount,1);eq(p.unchangedCount,0);eq(p.additions,[two]);eq(p.items[0].changes,[{prayer:0,kind:"congregation",before:"06:00",after:"06:10"}]);eq(JSON.stringify(existing),before);eq(compareRows(existing,[one]).unchangedCount,1);
eq(coverage([one,two],"TEST MOSQUE","2026-11-25",7).missing,5);
eq(coverage(parseRows(line("X","2026-11-27")),"X","2026-11-27",1).partial,1);
eq(coverage(parseRows(line("X","2026-11-27",times.map((v,i)=>i===10?"12:00":i===11?"12:30":v))),"X","2026-11-27",1).complete,1);
for(const raw of ["",line("X","2026-02-30"),line("X","2026-11-25",["01:00"]),line("X","2026-11-25",Array(12).fill("")),line("X","2026-11-25",Array(12).fill("99:00")),line("X","2026-11-25",Array(12).fill("12:00")),line("X","2026-11-25")+"\n"+line("x","2026-11-25"),line("X","2026-03-29",["01:00","01:30",...Array(10).fill("")]),"x".repeat(60001),line("X","2026-11-25",["06:00","05:30",...Array(10).fill("")]),line("X","2026-11-25").repeat(32)])reject(()=>parseRows(raw));
reject(()=>coverage(existing,"X","2100-12-31",2));reject(()=>compareRows(existing,[one,one]));
console.log("PASS",checks,"isolated timetable assertions across",dates,"dates; no live timetable or application acceptance implied.");
