import {readFileSync,statSync} from "node:fs";
import {evaluateRelease} from "../src/features/rc60/releaseGate.mjs";
const [candidate,path,...extra]=process.argv.slice(2);
if(!candidate||!path||extra.length||!statSync(path).isFile()||statSync(path).size>32000)throw Error("Supply exact 40-character candidate SHA and a bounded JSON evidence file.");
const evidence=JSON.parse(readFileSync(path,"utf8"));
const result=evaluateRelease(candidate,evidence);
console.log(JSON.stringify(result,null,2));
// A complete checklist is only eligible for independent human review, not deployment.
process.exitCode=result.documented?0:2;
