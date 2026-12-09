/** Actual shared knowledge records and server selection; no network. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { VERIFIED_ZAKARIA_KNOWLEDGE as records } from "../supabase/functions/_shared/zakaria-knowledge.ts";
import { hasReviewedChatProvenance, rankReviewedChatKnowledge, fixedUnverifiedRidaAnswer, resolveKnowledgeSearchQuestion, isOfficialSourceReviewFresh, MAX_OFFICIAL_SOURCE_AGE_DAYS } from "../supabase/functions/_shared/knowledge-selection.ts";
import { hasQualifiedEditorialApproval, hasRequiredEditorialApproval } from "../supabase/functions/_shared/editorial-review.ts";
import { parseChatKnowledgeSources } from "../src/features/chat/source-validation.ts";
import { hasValidProvenance } from "../src/zakaria-ai/knowledge/retrieval.ts";
const boys="rida-boys-high-school-profile", girls="rida-girls-high-school-profile", nursery="rida-early-years-nursery-profile", directory="zakaria-rida-education-listing";
const ids=(q,docs=records)=>rankReviewedChatKnowledge(q,docs).map(x=>x.doc.id);
const boy=records.find(x=>x.id===boys);
const edgeSource = await readFile(new URL("../supabase/functions/zakaria-ai-chat/index.ts", import.meta.url), "utf8");
const clientInstructionSource = await readFile(new URL("../src/zakaria-ai/instructions.ts", import.meta.url), "utf8");
const answerModeCopySource = await readFile(new URL("../src/features/interface-copy.ts", import.meta.url), "utf8");
let passed=0;
function check(name,test){test();console.log("PASS "+name);passed++;}
check("all existing curated records retain provenance eligibility",()=>assert.ok(records.every(hasReviewedChatProvenance)));
check("official local source freshness window is exactly 90 calendar days",()=>{
 const now=Date.parse("2026-12-09T12:00:00.000Z");
 assert.equal(MAX_OFFICIAL_SOURCE_AGE_DAYS,90);
 assert.equal(isOfficialSourceReviewFresh("2026-09-10",now),true);
 assert.equal(isOfficialSourceReviewFresh("2026-09-09",now),false);
 assert.equal(isOfficialSourceReviewFresh("2026-12-10",now),false);
 assert.equal(isOfficialSourceReviewFresh("2026-02-31",now),false);
 assert.equal(isOfficialSourceReviewFresh("2026-12-09",Number.NaN),false);
});
check("expired official school pages cannot enter model retrieval context",()=>{
 assert.equal(hasReviewedChatProvenance({...boy,lastCheckedAt:"2020-01-01"}),false);
 assert.deepEqual(ids("Rida Boys contact",[{...boy,lastCheckedAt:"2020-01-01"}]),[]);
});
check("fresh official local records remain retrievable before their review expiry",()=>{
 assert.equal(hasReviewedChatProvenance({...boy,lastCheckedAt:"2026-12-09"}),true);
 assert.equal(hasValidProvenance({...boy,lastCheckedAt:"2026-12-09"}),true);
 assert.equal(hasValidProvenance({...boy,lastCheckedAt:"2020-01-01"}),false);
});
check("non-local Tabligh educational sources are not expired by the local-facts rule",()=>{
 const tabligh=records.find(x=>x.category==="tabligh");
 assert.ok(tabligh);
 assert.equal(hasReviewedChatProvenance({...tabligh,lastCheckedAt:"2020-01-01"}),true);
});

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
check("apostrophe and transliteration variants resolve to Da'wah and Tabligh",()=>{
 for(const question of ["What is Da'wat-e-Illallah?","Explain Da’wat e Illallah","What is Da'wah?"]) assert.ok(ids(question).includes("tabligh-six-point-dawah-tabligh"),question);
});
check("short follow-ups reuse the latest substantive user topic for retrieval",()=>{
 const previous=["What are the Six Points of Tabligh?","Why?"];
 assert.equal(resolveKnowledgeSearchQuestion("Explain more",previous),"What are the Six Points of Tabligh?");
 assert.ok(ids(resolveKnowledgeSearchQuestion("Why?",previous)).includes("tabligh-six-points-overview"));
});
check("standalone questions are never replaced by earlier conversation topics",()=>{
 assert.equal(resolveKnowledgeSearchQuestion("What is Salah?",["What are the Six Points of Tabligh?"]),"What is Salah?");
});
check("ambiguous follow-ups without safe prior context remain unchanged",()=>{
 assert.equal(resolveKnowledgeSearchQuestion("Why?",[]),"Why?");
});
check("retrieval query resolution is bounded and ignores blank history entries",()=>{
 assert.equal(resolveKnowledgeSearchQuestion("Tell me more",["  ","What are the Five Masjid A'maals?".repeat(100)]).length,2000);
});



check("reviewed knowledge context is returned as explicit display metadata",()=>{
 const sources=[{title:"Official contact details",sourceUrl:"https://www.zakariamasjid.org.uk/contact",checkedAt:"2026-10-22"}];
 assert.deepEqual(parseChatKnowledgeSources(sources),sources);
});
check("reviewed context links reject unapproved hosts",()=>{
 assert.deepEqual(parseChatKnowledgeSources([{title:"Fake",sourceUrl:"https://example.com/fake",checkedAt:"2026-10-22"}]),[]);
});
check("reviewed context links reject URL credentials, ports, queries and fragments",()=>{
 for(const sourceUrl of ["https://user@www.zakariamasjid.org.uk/contact","https://www.zakariamasjid.org.uk:444/contact","https://www.zakariamasjid.org.uk/contact?next=https://example.com","https://www.zakariamasjid.org.uk/contact#section"])
  assert.deepEqual(parseChatKnowledgeSources([{title:"Official",sourceUrl,checkedAt:"2026-10-22"}]),[]);
});
check("reviewed context metadata rejects invalid dates and oversized titles",()=>{
 assert.deepEqual(parseChatKnowledgeSources([{title:"Official",sourceUrl:"https://www.zakariamasjid.org.uk/contact",checkedAt:"2026-02-31"},{title:"x".repeat(161),sourceUrl:"https://www.zakariamasjid.org.uk/contact",checkedAt:"2026-10-22"}]),[]);
});
check("reviewed context metadata is capped and deduplicated",()=>{
 const source={title:"Official",sourceUrl:"https://www.zakariamasjid.org.uk/contact",checkedAt:"2026-10-22"};
 assert.equal(parseChatKnowledgeSources([source,source,{...source,sourceUrl:"https://rbhs.org.uk/"},{...source,sourceUrl:"https://rghs.org.uk/"},{...source,sourceUrl:"https://ridanursery.org.uk/"}]).length,3);
});
check("edge response carries source metadata only when reviewed context was supplied",()=>{
 assert.ok(edgeSource.includes("sources: knowledgeSources"));
 assert.ok(edgeSource.includes("!citationFallback && knowledgeSources.length > 0"));
 assert.ok(edgeSource.includes("const sources = ranked.flatMap"));
});
check("chat UI labels supplied context without claiming answer-level verification",async()=>{
 const chatSource=await readFile(new URL("../src/components/ChatSection.tsx",import.meta.url),"utf8");
 assert.ok(chatSource.includes("Reviewed context supplied to the AI"));
 assert.ok(chatSource.includes("does not identify which individual claims came from each record"));
});

check("Study together UI explains the optional active-recall finish in English and Urdu",()=>{
 assert.ok(answerModeCopySource.includes("recap and optional self-check"));
 assert.ok(answerModeCopySource.includes("ایک اختیاری سوال سے خود کو آزمائیں"));
});

check("Study together teaching contract stays aligned between client guidance and server prompt",()=>{
 const rule="Use a small-step learning sequence when the user is learning: answer first, explain 2–4 key steps when useful, define important terms, label examples as illustrative rather than evidence, and finish with a concise recap plus one optional self-check question. Do not force this structure onto simple questions or when the user asks for a different format.";
 assert.ok(clientInstructionSource.includes(rule));
 assert.ok(edgeSource.includes(rule));
 assert.ok(edgeSource.includes("state when the curated knowledge base did not return a source"));
 assert.ok(edgeSource.includes("Keep examples clearly illustrative, not religious evidence."));
});

check("edge retrieval uses prior user turns but does not inherit a private latest turn",()=>{
 assert.ok(edgeSource.includes("buildZakariaKnowledgeContext(message, history ?? [])"));
 assert.ok(edgeSource.includes("findChatPrivacyFlags(latestPreviousUserMessage.content).length === 0"));
 assert.ok(edgeSource.includes("rankReviewedChatKnowledge(retrievalQuestion, VERIFIED_ZAKARIA_KNOWLEDGE)"));
});

const editorial = {
 lessonId:"synthetic-lesson", createdBy:"synthetic-author", reviewedContent:"Synthetic lesson body", version:1, status:"approved",
 source:{title:"Synthetic source",authorOrEditor:"Synthetic editor",publisher:"Synthetic publisher",
 edition:"Test edition",publicationYear:2020,locator:"Chapter 1",identifier:"TEST-001",reference:"https://example.test/lesson-source",
 originalLanguage:"Arabic",representation:"translation",translator:"Synthetic translator"},
 reviewer:{reviewerId:"synthetic-reviewer",displayName:"Synthetic Reviewer",
 qualification:"Test-only qualification",institutionOrAuthority:"Test fixture",
 reviewedAt:"2026-12-03T10:00:00.000Z",decision:"approve",
 rationale:"Synthetic test evidence only",evidenceReference:"test://editorial/1"},
 history:[{version:1,from:"pending-review",to:"approved",actorId:"synthetic-reviewer",
 occurredAt:"2026-12-03T10:00:00.000Z",note:"Synthetic approval event"}],
};
check("server-side Islamic lesson categories require explicit editorial approval",()=>{
 for(const category of ["islamic","quran","hadith","worship"]) assert.equal(hasRequiredEditorialApproval(category,undefined),false);
});
check("non-lesson community records retain existing eligibility policy",()=>{
 for(const category of ["zakaria","rida","community","tabligh"]) assert.equal(hasRequiredEditorialApproval(category,undefined),true);
});
check("complete synthetic editorial evidence passes server gate",()=>{
 assert.equal(hasQualifiedEditorialApproval(editorial),true);
 assert.equal(hasRequiredEditorialApproval("quran",editorial),true);
});
check("server gate rejects missing translator for translated lesson",()=>{
 const {translator,...source}=editorial.source;
 assert.equal(hasQualifiedEditorialApproval({...editorial,source}),false);
});
check("server gate rejects mismatched reviewer and approval event identities",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,history:[{...editorial.history[0],actorId:"different-reviewer"}]}),false);
});
check("server gate rejects a backdated or mismatched approval timestamp",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,history:[{...editorial.history[0],occurredAt:"2026-12-02T10:00:00.000Z"}]}),false);
 assert.equal(hasQualifiedEditorialApproval({...editorial,reviewer:{...editorial.reviewer,reviewedAt:"2026-12-03"}}),false);
});
check("server gate rejects out-of-order earlier editorial history events",()=>{
 const earlier={version:1,from:"draft",to:"pending-review",actorId:"synthetic-author",
  occurredAt:"2026-12-03T10:01:00.000Z",note:"Synthetic submission event"};
 assert.equal(hasQualifiedEditorialApproval({...editorial,history:[earlier,editorial.history[0]]}),false);
});
check("server gate rejects a history event that does not transition from pending review",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,history:[{...editorial.history[0],from:"draft"}]}),false);
});
check("server chat selector fails closed on Islamic lesson candidates without editorial evidence",()=>{
 assert.equal(hasReviewedChatProvenance({...boy,category:"quran",provenance:"general-islamic"}),false);
});

check("server gate binds reviewer approval to exact lesson and source metadata",()=>{
 const expected={lessonId:"synthetic-lesson",sourceTitle:"Synthetic source",sourceReference:"https://example.test/lesson-source",content:"Synthetic lesson body"};
 assert.equal(hasRequiredEditorialApproval("quran",editorial,expected),true);
 assert.equal(hasRequiredEditorialApproval("quran",editorial,{...expected,lessonId:"different-lesson"}),false);
 assert.equal(hasRequiredEditorialApproval("quran",editorial,{...expected,sourceReference:"https://example.test/other-source"}),false);
});
check("server gate rejects source-title substitution after approval",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,source:{...editorial.source,title:"Different source"}},{lessonId:"synthetic-lesson",sourceTitle:"Synthetic source",sourceReference:"https://example.test/lesson-source"}),false);
});
check("server gate fails closed on malformed or missing source metadata",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,source:undefined}),false);
 assert.equal(hasQualifiedEditorialApproval({...editorial,history:[null]}),false);
});
check("server gate rejects author self-approval",()=>{
 const selfReview={...editorial,reviewer:{...editorial.reviewer,reviewerId:"synthetic-author"},
 history:[{...editorial.history[0],actorId:"synthetic-author"}]};
 assert.equal(hasQualifiedEditorialApproval(selfReview),false);
});
check("server gate rejects content changed after approval",()=>{
 assert.equal(hasQualifiedEditorialApproval({...editorial,reviewedContent:"Tampered lesson text"},{lessonId:"synthetic-lesson",sourceTitle:"Synthetic source",sourceReference:"https://example.test/lesson-source",content:"Synthetic lesson body"}),false);
});
console.log("Reviewed knowledge selection: "+passed+"/"+passed+" passed.");
