/** Synthetic transport failures only; no live requests or credentials. */
import assert from "node:assert/strict";
import { fetchUntilAborted } from "../supabase/functions/_shared/operation-deadline.ts";
import { readBoundedTextResponse } from "../supabase/functions/_shared/bounded-json-response.ts";
import { lookupHadithByReference, parseExplicitHadithReference } from "../supabase/functions/_shared/hadith-lookup.ts";
import { classifyPossibleSafeguardingDisclosure } from "../supabase/functions/_shared/safeguarding-secondary-check.ts";
import { fetchTodayPrayerTimetable } from "../supabase/functions/_shared/official-live-data.ts";

let passed=0;
async function check(label, work) { await work(); passed++; console.log("PASS "+label); }
const tick=()=>new Promise(resolve=>setImmediate(resolve));
await check("pre-aborted fetch does not make an upstream request", async()=>{
  const ac=new AbortController(); ac.abort(); let calls=0;
  await assert.rejects(fetchUntilAborted(ac.signal,async()=>{calls++;return Response.json({});}),{name:"AbortError"});
  assert.equal(calls,0);
});
await check("late headers are rejected and their abandoned body is cancelled", async()=>{
  const ac=new AbortController(); let finish; let cancellations=0;
  const response=new Response(new ReadableStream({cancel(){cancellations++;return new Promise(()=>{});}}));
  const pending=fetchUntilAborted(ac.signal,()=>new Promise(resolve=>{finish=resolve;}));
  await Promise.resolve();
  ac.abort(); await assert.rejects(pending,{name:"AbortError"});
  finish(response); await tick(); assert.equal(cancellations,1);
});
await check("invalid declared length rejects and cancels before reading", async()=>{
  let cancellations=0;
  const response=new Response(new ReadableStream({cancel(){cancellations++;}}),{headers:{"content-length":"invalid"}});
  await assert.rejects(readBoundedTextResponse(response,1024),/size/);
  assert.equal(cancellations,1);
});
await check("strict text reader rejects broken UTF-8", async()=>{
  const response=new Response(new Uint8Array([0xc3,0x28]));
  await assert.rejects(readBoundedTextResponse(response,1024),TypeError);
  assert.equal(response.body.locked,false);
});
await check("aborted text read refuses a plausible but incomplete page", async()=>{
  const ac=new AbortController();let cancelled=0;
  const response=new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode("<html>partial</html>"));},cancel(){cancelled++;}}));
  const p=readBoundedTextResponse(response,1024,ac.signal);
  await Promise.resolve(); ac.abort(); await assert.rejects(p,{name:"AbortError"});
  assert.equal(cancelled,1);assert.equal(response.body.locked,false);
});
const reference=parseExplicitHadithReference("Bukhari 1");
await check("hadith lookup accepts no misleading JSON-like content type",async()=>{
 const result=await lookupHadithByReference(reference,"synthetic-key",async()=>new Response("{}",{headers:{"content-type":"text/application/json"}}));
 assert.deepEqual(result,{ok:false,reason:"invalid-response"});
});
await check("hadith lookup rejects malformed UTF-8 and does not cache source requests",async()=>{
 let init;
 const result=await lookupHadithByReference(reference,"synthetic-key",async(_url,opts)=>{init=opts;return new Response(new Uint8Array([0xc3,0x28]),{headers:{"content-type":"application/json"}});});
 assert.deepEqual(result,{ok:false,reason:"invalid-response"});
 assert.equal(init.cache,"no-store");assert.equal(init.credentials,"omit");assert.equal(init.redirect,"error");
});
await check("classifier returns null rather than waiting for stalled headers",async()=>{
 const result=await classifyPossibleSafeguardingDisclosure("I need help", {apiKey:"synthetic", model:"synthetic",timeoutMs:100,fetcher:()=>new Promise(()=>{})});
 assert.equal(result,null);
});
await check("classifier cancels a stalled response stream on deadline",async()=>{
 let cancelled=0;
 const body=new Response(new ReadableStream({cancel(){cancelled++;return new Promise(()=>{});}}));
 const result=await classifyPossibleSafeguardingDisclosure("I need help", {apiKey:"synthetic",model:"synthetic",timeoutMs:100,fetcher:async()=>body});
 assert.equal(result,null);assert.equal(cancelled,1);assert.equal(body.body.locked,false);
});
await check("unapproved official redirect does not wait for body cancellation or visit the other host",async()=>{
 const original=globalThis.fetch;let calls=[];let cancelled=0;
 try {
  globalThis.fetch=async(url)=>{calls.push(url);return new Response(new ReadableStream({cancel(){cancelled++;return new Promise(()=>{});}}),{status:302,headers:{location:"https://unapproved.example/"}});};
  assert.equal(await fetchTodayPrayerTimetable(new Date("2026-11-21T12:00:00Z")),null);
  assert.equal(calls.length,2);assert.equal(cancelled,2);assert.ok(calls.every(url=>!url.includes("unapproved")));
 } finally {globalThis.fetch=original;}
});
console.log("Upstream failure recovery tests: "+passed+"/"+passed+" passed.");
