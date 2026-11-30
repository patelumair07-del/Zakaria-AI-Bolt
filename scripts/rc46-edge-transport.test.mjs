import {test} from "node:test";
import assert from "node:assert/strict";
import {readBoundedJson,PayloadLimitError,validTranslation,validRateCount,mediaTypeIsJson,allowedBrowserOrigin} from "../supabase/functions/zakaria-ai-chat/transport.ts";
const signal=()=>new AbortController().signal;
test("actual byte limit, not reserialized object size",async()=>{
 for(const body of ['{"a":1}','{"a":1,"a":2}','{"a":"😀"}']){
  const bytes=new TextEncoder().encode(body).length;
  assert.deepEqual(await readBoundedJson(new Response(body),bytes,signal()),JSON.parse(body));
  await assert.rejects(readBoundedJson(new Response(body),bytes-1,signal()),PayloadLimitError);
 }
 await assert.rejects(readBoundedJson(new Response("{}".padEnd(1000)),10,signal()),PayloadLimitError);
});
test("content length and strict UTF-8 validation",async()=>{
 for(const value of ["-1","NaN","999999"])await assert.rejects(readBoundedJson(new Response("{}",{headers:{"content-length":value}}),32,signal()),PayloadLimitError);
 await assert.rejects(readBoundedJson(new Response(new Uint8Array([123,34,255,34,125])),32,signal()));
 await assert.rejects(readBoundedJson(new Response("{"),32,signal()));
});
test("split multibyte chunk and no declared content length",async()=>{
 const bytes=new TextEncoder().encode('{"a":"😀"}');
 const stream=new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close()}});
 assert.deepEqual(await readBoundedJson(new Response(stream),bytes.length,signal()),{a:"😀"});
});
test("aborted body read cancels stream, never waits indefinitely",async()=>{
 const controller=new AbortController();let cancelled=false;
 const stream=new ReadableStream({start(){},cancel(){cancelled=true}});
 const pending=readBoundedJson(new Response(stream),1024,controller.signal);
 controller.abort();
 await assert.rejects(pending,{name:"AbortError"});
 assert.equal(cancelled,true);
 await assert.rejects(readBoundedJson(new Response("{}"),32,controller.signal),{name:"AbortError"});
});
test("strict source provenance checks and count validation",()=>{
 const valid={text:"Synthetic translation fixture",numberInSurah:255,surah:{number:2},edition:{identifier:"en.sahih",englishName:"Saheeh International"}};
 assert.equal(validTranslation(valid,2,255,"en.sahih"),true);
 for(const candidate of [null,[],{}, {...valid,text:" "},{...valid,text:"x".repeat(12001)},{...valid,numberInSurah:256},{...valid,surah:{number:3}},{...valid,edition:{identifier:"en.other",englishName:"Saheeh International"}},{...valid,edition:{identifier:"en.sahih",englishName:"Other"}}])assert.equal(validTranslation(candidate,2,255,"en.sahih"),false);
 for(const n of [0,-1,1.2,Infinity,NaN,"1",null])assert.equal(validRateCount(n),false);
 for(const n of [1,10,11,Number.MAX_SAFE_INTEGER])assert.equal(validRateCount(n),true);
});
test("explicit browser origin and media type",()=>{
 for(const value of ["application/json","Application/JSON; charset=UTF-8",'application/json; charset="utf-8"'])assert.equal(mediaTypeIsJson(value),true);
 for(const value of [null,"text/plain","application/jsonp","application/json; charset=latin1"])assert.equal(mediaTypeIsJson(value),false);
 const configured="https://staging.example.test";
 assert.equal(allowedBrowserOrigin(configured,configured),true);assert.equal(allowedBrowserOrigin(null,configured),true);
 for(const value of ["null","https://evil.example.test","http://staging.example.test",configured+"/"])assert.equal(allowedBrowserOrigin(value,configured),false);
 assert.equal(allowedBrowserOrigin("https://not-configured.invalid","https://not-configured.invalid"),false);
});

test("rejecting a declared oversized body also cancels unread stream",async()=>{
 let cancelled=false;
 const stream=new ReadableStream({start(){},cancel(){cancelled=true}});
 await assert.rejects(readBoundedJson(new Response(stream,{headers:{"content-length":"1000"}}),10,signal()),PayloadLimitError);
 assert.equal(cancelled,true);
});
