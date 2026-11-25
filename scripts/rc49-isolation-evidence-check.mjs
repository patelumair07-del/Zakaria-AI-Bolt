import assert from "node:assert/strict";
import {isExpectedDenial} from "../src/features/rc49/isolationEvidence.mjs";
let n=0;
for(const op of ["signed-read-or-mutation","anonymous-read","insert"])for(const status of [200,201,204,400,401,403,404,409,429,500,503])for(const data of [null,[],[{}],{}]){
 const ok=status<300;
 const expected=status===403||status===401&&op==="anonymous-read"||status===200&&op!=="insert"&&Array.isArray(data)&&data.length===0;
 assert.equal(isExpectedDenial({ok,status,data},op),expected);n++;
}
console.log("PASS",n,"denial-result matrix checks; no live requests");
