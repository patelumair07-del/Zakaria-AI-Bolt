import test from "node:test";
import assert from "node:assert/strict";
import {RELEASE_GATES,evaluateRelease} from "../src/features/rc60/releaseGate.mjs";
const candidate="a".repeat(40);
const records=RELEASE_GATES.map(g=>({id:g.id,candidate,status:"passed",reference:"synthetic-evidence",reviewedBy:"synthetic-reviewer"}));
test("every subset of release evidence remains fail closed",()=>{for(let mask=0;mask<4096;mask++){const entries=records.filter((_,i)=>(mask&(1<<i))!==0),r=evaluateRelease(candidate,entries);assert.equal(r.outstanding.length,12-entries.length);assert.equal(r.documented,mask===4095);assert.equal(r.productionApproval,false)}});
test("rejects stale evidence, invalid or duplicate records",()=>{for(const e of records){const r=evaluateRelease(candidate,records.map(x=>x.id===e.id?{...x,candidate:"b".repeat(40)}:x));assert.equal(r.documented,false);assert.ok(r.outstanding.includes(e.id))}assert.throws(()=>evaluateRelease(candidate,[records[0],records[0]]));assert.throws(()=>evaluateRelease(candidate,[{...records[0],productionApproval:true}]));assert.throws(()=>evaluateRelease("HEAD",records))});
