import {test} from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync,sign} from "node:crypto";
import {encodePacket} from "../src/features/rc56/knowledgePipeline.mjs";
import {SOURCE_DIRECTORY} from "../src/features/rc52/websiteSources.mjs";
import {prepareReview,canonicalReview,verifyReview,validateRegistry,packetIdentity,recheckReceipt} from "./editorial/review.mjs";
const candidate="a".repeat(40),issuedAt="2026-11-26T10:00:00.000Z",expiresAt="2026-12-01T10:00:00.000Z",now=Date.parse("2026-11-27T10:00:00.000Z");
const draft={category:"islamic",language:"en",title:"Synthetic test title",claim:"Synthetic fixture — not religious material",sourceTitle:"Test source",sourceReference:"Test reference",websiteId:"",reviewQuestion:"Test review"};
const raw=encodePacket([draft,{...draft,title:"Second synthetic title",claim:"Second synthetic fixture"},{...draft,title:"Third synthetic title",claim:"Third synthetic fixture"}],SOURCE_DIRECTORY);
const decisions=[{index:0,decision:"approve",note:"Fixture only"},{index:1,decision:"reject",note:"Fixture rejection"},{index:2,decision:"revise",note:"Fixture revision"}];
function fixture(){
 const pairs=[generateKeyPairSync("ed25519"),generateKeyPairSync("ed25519")];
 const registry={format:"zakaria-editorial-trust-v1",reviewers:pairs.map((p,i)=>({id:i?"release-fixture":"qualified-fixture",personId:i?"person-beta":"person-alpha",role:i?"release-reviewer":"qualified-reviewer",categories:["islamic"],publicKey:p.publicKey.export({type:"spki",format:"der"}).toString("base64"),validFrom:"2026-11-01T00:00:00.000Z",validUntil:"2027-01-01T00:00:00.000Z",revoked:false}))};
 const payload=prepareReview(raw,candidate,issuedAt,expiresAt,decisions);
 const signatures=pairs.map((p,i)=>({reviewerId:registry.reviewers[i].id,signature:sign(null,Buffer.from(canonicalReview(payload,raw)),p.privateKey).toString("base64")}));
 return {raw,payload,signatures,registry,candidate,now};
}
test("genuine two independent Ed25519 signatures; only accepted candidate returned",()=>{
 const f=fixture(),r=verifyReview(f);assert.equal(r.approvedCandidates.length,1);assert.deepEqual(r.approvedCandidates[0].draft,draft);assert.equal(r.rejected,1);assert.equal(r.revisionRequired,1);assert.equal(r.reviewers.length,2);assert.equal(r.publicationApproved,false);assert.equal(r.productionApproval,false);
 assert.equal(verifyReview({...f,raw:JSON.stringify(JSON.parse(raw))}).packetSha256,r.packetSha256);
});
test("closed trust, tamper, stale and wrong candidate",()=>{
 const f=fixture();
 for(const patch of [{registry:{format:"zakaria-editorial-trust-v1",reviewers:[]}},{candidate:"b".repeat(40)},{now:Date.parse(expiresAt)+1},{now:Date.parse(issuedAt)-1},{signatures:[]},{signatures:[f.signatures[0],f.signatures[0]]},{payload:{...f.payload,decisions:f.payload.decisions.map((r,i)=>i===0?{...r,note:"tampered"}:r)}},{raw:raw.replace("Synthetic fixture","Modified fixture")}])assert.throws(()=>verifyReview({...f,...patch}));
});
test("separation of duties, revoked, out-of-scope, expired and reused keys blocked",()=>{
 const f=fixture(),[a,b]=f.registry.reviewers;
 for(const patch of [{role:a.role},{personId:a.personId},{publicKey:a.publicKey},{revoked:true},{categories:["quran"]},{validUntil:"2026-11-28T00:00:00.000Z"},{validFrom:"2026-11-27T00:00:00.000Z"}])assert.throws(()=>verifyReview({...f,registry:{...f.registry,reviewers:[a,{...b,...patch}]}}));
 assert.throws(()=>validateRegistry({...f.registry,reviewers:[a,{...b,id:a.id}]}));
});
test("strict packet and decision canonicalisation",()=>{
 const f=fixture();
 assert.throws(()=>prepareReview(raw,candidate,issuedAt,"2027-01-01T00:00:00.000Z",decisions));
 assert.throws(()=>prepareReview(raw,candidate,issuedAt,expiresAt,decisions.slice(0,1)));
 assert.throws(()=>prepareReview(raw,candidate,issuedAt,expiresAt,[...decisions].reverse()));
 assert.throws(()=>prepareReview(raw,candidate,issuedAt,expiresAt,[{...decisions[0],extra:true},...decisions.slice(1)]));
 assert.throws(()=>packetIdentity(JSON.stringify({format:"zakaria-knowledge-review-packet",version:1,status:"pending-review",entries:[]})));
 assert.throws(()=>canonicalReview({...f.payload,packetSha256:"0".repeat(64)},raw));
});
test("100 randomized authentic signatures and tampering checks",()=>{
 for(let i=0;i<100;i++){const f=fixture();assert.equal(verifyReview(f).approvedCandidates.length,1);const signature=Buffer.from(f.signatures[0].signature,"base64");signature[i%64]^=1;assert.throws(()=>verifyReview({...f,signatures:[{...f.signatures[0],signature:signature.toString("base64")},f.signatures[1]]}));}
});

test("receipt must be independently reverified with original evidence and current registry",()=>{const f=fixture(),r=verifyReview(f);assert.deepEqual(recheckReceipt(r,f),r);assert.deepEqual(recheckReceipt(JSON.parse(JSON.stringify(r)),f),r);for(const forged of [{...r,publicationApproved:true},{...r,approvedCandidates:[{...r.approvedCandidates[0],draft:{...draft,claim:"Changed"}}]},{...r,extra:1},{...r,reviewSha256:"0".repeat(64)}])assert.throws(()=>recheckReceipt(forged,f),/Receipt does not match/);assert.throws(()=>recheckReceipt(r,{...f,now:Date.parse(expiresAt)+1}));assert.throws(()=>recheckReceipt(r,{...f,registry:{...f.registry,reviewers:f.registry.reviewers.map((x,i)=>i?x:{...x,revoked:true})}}));});
