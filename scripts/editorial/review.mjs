// RC64: offline signed editorial acceptance. No private keys, live services or automatic publication.
import {createHash,createPublicKey,verify} from "node:crypto";
import {decodePacket,encodePacket} from "../../src/features/rc56/knowledgePipeline.mjs";
import {SOURCE_DIRECTORY} from "../../src/features/rc52/websiteSources.mjs";
const CATEGORIES=["islamic","quran","hadith","worship","tabligh","zakaria","rida","community"];
const MAX_AGE=30*86400000;
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const digest=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const hash=b=>createHash("sha256").update(b).digest("hex");
const exact=(v,k)=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.prototype.hasOwnProperty.call(v,x));
const check=(v,m)=>{if(!v)throw Error(m)};
const identifier=s=>typeof s==="string"&&/^[a-z][a-z0-9-]{2,63}$/.test(s);
function text(s,max){check(typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s),"Invalid review text.");return s}
function time(s){check(typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s),"Invalid review timestamp.");const n=Date.parse(s);check(Number.isFinite(n)&&new Date(n).toISOString()===s,"Invalid review timestamp.");return n}
function b64(s,max){check(typeof s==="string"&&s.length<=max&&/^[A-Za-z0-9+/]+={0,2}$/.test(s),"Invalid signature/key encoding.");const b=Buffer.from(s,"base64");check(b.toString("base64")===s,"Noncanonical signature/key encoding.");return b}
export function packetIdentity(raw){
 const entries=decodePacket(raw,SOURCE_DIRECTORY);check(entries.length>0,"Empty packet.");
 const canonical=encodePacket(entries,SOURCE_DIRECTORY);
 return {entries,packetSha256:hash(canonical)};
}
export function prepareReview(raw,candidate,issuedAt,expiresAt,decisions){
 check(sha(candidate),"Exact source candidate required.");
 const {entries,packetSha256}=packetIdentity(raw);
 const start=time(issuedAt),end=time(expiresAt);check(end>start&&end-start<=MAX_AGE,"Review window exceeds 30 days.");
 check(Array.isArray(decisions)&&decisions.length===entries.length,"Every draft needs a decision.");
 const rows=decisions.map((r,index)=>{
  check(exact(r,["index","decision","note"])&&r.index===index&&["approve","reject","revise"].includes(r.decision),"Invalid or unordered review decision.");
  return {index,decision:r.decision,note:text(r.note,500)};
 });
 return {format:"zakaria-editorial-review-v1",candidate,packetSha256,issuedAt,expiresAt,decisions:rows};
}
export function canonicalReview(payload,raw){
 check(exact(payload,["format","candidate","packetSha256","issuedAt","expiresAt","decisions"])&&payload.format==="zakaria-editorial-review-v1"&&digest(payload.packetSha256),"Invalid review payload.");
 const p=prepareReview(raw,payload.candidate,payload.issuedAt,payload.expiresAt,payload.decisions);
 check(p.packetSha256===payload.packetSha256,"Review packet digest mismatch.");
 return JSON.stringify(p);
}
export function validateRegistry(registry){
 check(exact(registry,["format","reviewers"])&&registry.format==="zakaria-editorial-trust-v1"&&Array.isArray(registry.reviewers)&&registry.reviewers.length<=64,"Invalid reviewer registry.");
 const ids=new Set(),fingerprints=new Set(),people=new Set();
 return registry.reviewers.map(r=>{
  check(exact(r,["id","personId","role","categories","publicKey","validFrom","validUntil","revoked"])&&identifier(r.id)&&identifier(r.personId)&&!ids.has(r.id)&&!people.has(r.personId)&&["qualified-reviewer","release-reviewer"].includes(r.role)&&typeof r.revoked==="boolean"&&Array.isArray(r.categories)&&r.categories.length>0&&r.categories.length<=8&&r.categories.every(c=>CATEGORIES.includes(c))&&new Set(r.categories).size===r.categories.length,"Invalid or duplicate reviewer.");
  const from=time(r.validFrom),until=time(r.validUntil);check(until>from,"Invalid reviewer validity.");
  const encoded=b64(r.publicKey,256);const key=createPublicKey({key:encoded,format:"der",type:"spki"});check(key.asymmetricKeyType==="ed25519"&&key.export({format:"der",type:"spki"}).equals(encoded),"Only canonical Ed25519 public keys accepted.");
  const fingerprint=hash(encoded);check(!fingerprints.has(fingerprint),"Duplicate reviewer key.");
  ids.add(r.id);people.add(r.personId);fingerprints.add(fingerprint);return {...r,from,until,key,fingerprint};
 });
}
export function verifyReview({raw,payload,signatures,registry,candidate,now}){
 check(sha(candidate)&&Number.isSafeInteger(now),"Expected candidate and trusted clock required.");
 const canonical=canonicalReview(payload,raw),review=JSON.parse(canonical),issued=time(review.issuedAt),expires=time(review.expiresAt);
 check(review.candidate===candidate,"Review is bound to another candidate.");check(now>=issued&&now<=expires,"Review is not current.");
 const {entries}=packetIdentity(raw);const reviewers=validateRegistry(registry);
 check(Array.isArray(signatures)&&signatures.length===2,"Exactly two independent reviewer signatures required.");
 const accepted=[],seen=new Set();
 const scopes=new Set(entries.map(e=>e.category));
 for(const sig of signatures){
  check(exact(sig,["reviewerId","signature"])&&identifier(sig.reviewerId)&&!seen.has(sig.reviewerId),"Duplicate or invalid signature record.");
  const r=reviewers.find(x=>x.id===sig.reviewerId);
  check(r&&!r.revoked&&issued>=r.from&&expires<=r.until&&now>=r.from&&now<=r.until&&[...scopes].every(c=>r.categories.includes(c)),"Reviewer not trusted for this packet, category or period.");
  const signature=b64(sig.signature,128);check(signature.length===64&&verify(null,Buffer.from(canonical,"utf8"),r.key,signature),"Review signature verification failed.");
  seen.add(r.id);accepted.push({id:r.id,role:r.role,keySha256:r.fingerprint});
 }
 check(new Set(accepted.map(x=>x.role)).size===2,"A qualified reviewer and separate release reviewer are required.");
 const approved=review.decisions.filter(r=>r.decision==="approve").map(r=>({index:r.index,draft:entries[r.index],reviewNote:r.note}));
 return {format:"zakaria-editorial-acceptance-receipt-v1",candidate,packetSha256:review.packetSha256,reviewSha256:hash(canonical),issuedAt:review.issuedAt,expiresAt:review.expiresAt,reviewers:accepted.sort((a,b)=>a.id.localeCompare(b.id)),approvedCandidates:approved,rejected:review.decisions.filter(r=>r.decision==="reject").length,revisionRequired:review.decisions.filter(r=>r.decision==="revise").length,publicationApproved:false,productionApproval:false};
}

// A receipt is only a derived report. Recompute from original signatures and current pinned trust.
export function recheckReceipt(receipt,evidence){
 const current=verifyReview(evidence);
 const canonical=v=>{if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==="object")return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v};
 check(receipt&&typeof receipt==="object"&&!Array.isArray(receipt)&&JSON.stringify(canonical(receipt))===JSON.stringify(canonical(current)),"Receipt does not match independently reverified signatures.");
 return current;
}
