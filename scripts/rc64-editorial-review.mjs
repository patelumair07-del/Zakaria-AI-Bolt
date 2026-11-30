// Offline CLI. Trust registry is pinned in the repository; no alternate trust file argument.
import {readFileSync,writeFileSync,lstatSync} from "node:fs";
import {prepareReview,verifyReview,canonicalReview,recheckReceipt} from "./editorial/review.mjs";
const registryUrl=new URL("../config/editorial-trust.json",import.meta.url);
function read(p){const s=lstatSync(p);if(!s.isFile()||s.size>200000)throw Error("Invalid input file.");return readFileSync(p,"utf8")}
const json=p=>JSON.parse(read(p));
const [action,packet,candidate,...args]=process.argv.slice(2);
try{
 if(action==="prepare"&&args.length===4){
  const [issued,expires,decisions,out]=args,raw=read(packet),p=prepareReview(raw,candidate,issued,expires,json(decisions));
  writeFileSync(out,canonicalReview(p,raw),{flag:"wx",mode:0o600});console.log("Prepared exact canonical bytes for two independent offline reviewers. No approval or signature generated.");
 }else if(action==="verify"&&args.length===3){
  const [payload,signatures,out]=args;
  const receipt=verifyReview({raw:read(packet),payload:json(payload),signatures:json(signatures),registry:json(registryUrl),candidate,now:Date.now()});
  writeFileSync(out,JSON.stringify(receipt,null,2),{flag:"wx",mode:0o600});console.log(JSON.stringify({candidate,acceptedCandidates:receipt.approvedCandidates.length,rejected:receipt.rejected,revisionRequired:receipt.revisionRequired,publicationApproved:false}));
 }else if(action==="check-receipt"&&args.length===3){
  const [payload,signatures,receipt]=args;
  const r=recheckReceipt(json(receipt),{raw:read(packet),payload:json(payload),signatures:json(signatures),registry:json(registryUrl),candidate,now:Date.now()});
  console.log(JSON.stringify({candidate,acceptedCandidates:r.approvedCandidates.length,receiptMatches:true,publicationApproved:false,productionApproval:false}));
 }else throw Error("Usage: prepare packet.json commit issued-iso expires-iso decisions.json payload.json | verify packet.json commit payload.json signatures.json receipt.json | check-receipt packet.json commit payload.json signatures.json receipt.json");
}catch(e){console.error(e instanceof Error?e.message:"Editorial acceptance failed.");process.exitCode=1}
