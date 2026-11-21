/** Actual shared knowledge records and server selection; no network. */
import assert from "node:assert/strict";
import { VERIFIED_ZAKARIA_KNOWLEDGE as records } from "../supabase/functions/_shared/zakaria-knowledge.ts";
import { hasReviewedChatProvenance, rankReviewedChatKnowledge, fixedUnverifiedRidaAnswer } from "../supabase/functions/_shared/knowledge-selection.ts";
const boys="rida-boys-high-school-profile", girls="rida-girls-high-school-profile", nursery="rida-early-years-nursery-profile", directory="zakaria-rida-education-listing";
const ids=(q,docs=records)=>rankReviewedChatKnowledge(q,docs).map(x=>x.doc.id);
const boy=records.find(x=>x.id===boys);
let passed=0;
function check(name,test){test();console.log("PASS "+name);passed++;}
check("all existing curated records retain provenance eligibility",()=>assert.ok(records.every(hasReviewedChatProvenance)));
check("boys contact selects boys only",()=>assert.deepEqual(ids("How do I contact Rida Boys High School?"),[boys]));
check("girls admissions selects girls only",()=>assert.deepEqual(ids("Rida Girls admissions information"),[girls]));
check("early years selects nursery only",()=>assert.deepEqual(ids("What does Rida Early Years Nursery provide?"),[nursery]));
check("school abbreviations retain institution identity",()=>{
 assert.deepEqual(ids("RBHS contact"),[boys]);assert.deepEqual(ids("RGHS contact"),[girls]);
});
check("explicit comparison preserves both named schools",()=>assert.deepEqual(ids("Compare Rida Boys and Rida Girls"),[boys,girls]));
check("unspecified Rida enquiry selects the directory rather than a random school",()=>assert.deepEqual(ids("Tell me about Rida education"),[directory]));
check("general questions cannot pull school records by shared keywords",()=>assert.ok(!ids("What does Islam teach about school admissions and education?").some(id=>[boys,girls,nursery,directory].includes(id))));
check("unapproved or draft record is excluded before scoring",()=>{
 assert.deepEqual(ids("Rida Boys contact",[{...boy,approved:false}]),[]);
 assert.deepEqual(ids("Rida Boys contact",[{...boy,verificationStatus:"draft"}]),[]);
});
check("cross-school source substitution is rejected",()=>assert.equal(hasReviewedChatProvenance({...boy,sourceReference:{kind:"url",url:"https://rghs.org.uk/"}}),false));
check("wrong provenance and malformed review date are rejected",()=>{
 assert.equal(hasReviewedChatProvenance({...boy,provenance:"official-zakaria"}),false);
 assert.equal(hasReviewedChatProvenance({...boy,lastCheckedAt:"2026-02-30"}),false);
});
check("unsafe source addresses cannot enter context",()=>{
 for(const url of ["http://rbhs.org.uk/","https://rbhs.org.uk.evil.invalid/","https://evil@rbhs.org.uk/","https://rbhs.org.uk/?redirect=other","https://rbhs.org.uk/#foo"]) assert.equal(hasReviewedChatProvenance({...boy,sourceReference:{kind:"url",url}}),false);
});
check("changing school fees use reviewed links and no guessed amount",()=>{
 const answer=fixedUnverifiedRidaAnswer("What are the fees for Rida Girls?",records);
 assert.match(answer,/cannot confirm current/);assert.match(answer,/https:\/\/rghs\.org\.uk\//);
 assert.doesNotMatch(answer,/https:\/\/rbhs\.org\.uk\/|ridanursery\.org\.uk|£\d/);
});
check("availability and event date enquiries are limited but ordinary enquiry remains available",()=>{
 for(const q of ["Are Rida Boys admissions open?","What time is pick up at Rida Girls?","Does Rida Nursery have any spaces?","What events are on at Rida Girls?"]) assert.ok(fixedUnverifiedRidaAnswer(q,records));
 assert.equal(fixedUnverifiedRidaAnswer("How do I contact Rida Boys?",records),null);
 assert.equal(fixedUnverifiedRidaAnswer("What does Islam teach about education?",records),null);
});
check("a missing approved school record cannot be replaced with another one",()=>{
 assert.deepEqual(ids("Rida Girls contact",records.filter(x=>x.id!==girls)),[]);
 const answer=fixedUnverifiedRidaAnswer("Rida Girls fees",records.filter(x=>x.id!==girls));
 assert.match(answer,/cannot confirm/);assert.doesNotMatch(answer,/rbhs\.org\.uk|ridanursery\.org\.uk/);
});
check("Tabligh overview remains discoverable through the existing sources",()=>{
 assert.ok(ids("What are the Six Points of Tabligh?").includes("tabligh-six-points-overview"));
});
console.log("Reviewed knowledge selection: "+passed+"/"+passed+" passed.");
