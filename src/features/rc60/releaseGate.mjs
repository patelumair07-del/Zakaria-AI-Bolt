// RC60: decision support, not a cryptographic attestation or a deploy command.
export const RELEASE_GATES=Object.freeze([
 {id:"build",label:"Exact candidate locked build and tests"},
 {id:"browser",label:"All current browser acceptance suites"},
 {id:"hosting",label:"Protected exact-candidate hosting"},
 {id:"rollback",label:"Authorised rollback rehearsal"},
 {id:"identity",label:"Real two-account isolation and sign-out"},
 {id:"privacy",label:"Operational privacy and incident review"},
 {id:"devices",label:"Physical-device and accessibility acceptance"},
 {id:"parity",label:"Original feature and storage parity"},
 {id:"scholar",label:"Qualified scholarly and educational review"},
 {id:"ai",label:"Authorised live AI and reviewed source pipeline"},
 {id:"publishing",label:"Authorised timetable and publishing"},
 {id:"permission",label:"Institutional release permission"}
].map(Object.freeze));
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const clean=s=>typeof s==="string"&&s.length<=200&&/^[A-Za-z0-9][A-Za-z0-9 ._:/-]*$/.test(s)&&!s.includes("://");
export function evaluateRelease(candidate,entries){
 if(!sha(candidate)||!Array.isArray(entries)||entries.length>RELEASE_GATES.length)throw Error("Invalid candidate or evidence inventory.");
 const map=new Map();
 for(const e of entries){
  if(!e||typeof e!=="object"||Array.isArray(e)||Object.keys(e).length!==5||!["id","candidate","status","reference","reviewedBy"].every(k=>Object.prototype.hasOwnProperty.call(e,k))||!RELEASE_GATES.some(g=>g.id===e.id)||map.has(e.id)||!sha(e.candidate)||!["passed","failed","pending"].includes(e.status)||!clean(e.reference)||!clean(e.reviewedBy))throw Error("Invalid or duplicate evidence record.");
  map.set(e.id,e);
 }
 const gates=RELEASE_GATES.map(g=>{const e=map.get(g.id);return {...g,status:!e?"missing":e.candidate!==candidate?"stale":e.status}});
 const outstanding=gates.filter(g=>g.status!=="passed").map(g=>g.id);
 return {candidate,gates,outstanding,documented:outstanding.length===0,productionApproval:false,message:outstanding.length?"Release blocked by missing, stale or unsuccessful evidence.":"All checklist entries report a pass. Independent evidence authentication and explicit release-owner approval are still required."};
}
