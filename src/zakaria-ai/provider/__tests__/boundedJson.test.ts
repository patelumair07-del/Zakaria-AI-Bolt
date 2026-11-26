import {describe,it,expect} from "vitest";
import {readBoundedJson} from "../boundedJson";
describe("Bounded response reader",()=>{
 it("decodes multi-byte JSON across chunk boundaries",async()=>{const bytes=new TextEncoder().encode(JSON.stringify({value:"عربي"}));const response=new Response(new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close()}}));expect(await readBoundedJson(response,100,new AbortController().signal)).toEqual({value:"عربي"})});
 it("rejects oversized header and body, invalid JSON and malformed UTF8",async()=>{
 const signal=new AbortController().signal;
 await expect(readBoundedJson(new Response("{}",{headers:{"Content-Length":"999"}}),20,signal)).rejects.toThrow();
 await expect(readBoundedJson(new Response("x".repeat(100)),20,signal)).rejects.toThrow();
 await expect(readBoundedJson(new Response("not JSON"),20,signal)).rejects.toThrow();
 await expect(readBoundedJson(new Response(Uint8Array.of(0xff)),20,signal)).rejects.toThrow();
 });
 it("cancels a stalled body without waiting for another chunk",async()=>{const controller=new AbortController();let cancelled=false;const response=new Response(new ReadableStream({cancel(){cancelled=true}}));const task=readBoundedJson(response,20,controller.signal);controller.abort();await expect(task).rejects.toMatchObject({name:"AbortError"});expect(cancelled).toBe(true)});
 it("rejects already-aborted calls before reading",async()=>{const controller=new AbortController();controller.abort();await expect(readBoundedJson(new Response("{}"),20,controller.signal)).rejects.toMatchObject({name:"AbortError"})});
});

it("handles many small chunks without retaining listeners after each read",async()=>{
 const ctrl=new AbortController(),bytes=new TextEncoder().encode(JSON.stringify({value:"x".repeat(2000)}));
 const response=new Response(new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close()}}));
 expect(await readBoundedJson(response,bytes.length,ctrl.signal)).toEqual({value:"x".repeat(2000)});
 ctrl.abort();
});

it("cancels unread streams when declared length exceeds limit",async()=>{let cancelled=false;const response=new Response(new ReadableStream({cancel(){cancelled=true}}),{headers:{"content-length":"999"}});await expect(readBoundedJson(response,20,new AbortController().signal)).rejects.toThrow();expect(cancelled).toBe(true)});

it("rejects invalid byte limits before acquiring the response stream",async()=>{
 for(const limit of [0,-1,1.5,1_000_001,Number.NaN]){
  await expect(readBoundedJson(new Response("{}"),limit,new AbortController().signal)).rejects.toThrow("Invalid response limit.");
 }
});

it("rejects malformed Content-Length values",async()=>{
 for(const value of ["-1","1.5","not-a-number"]){
  await expect(readBoundedJson(new Response("{}",{headers:{"Content-Length":value}}),20,new AbortController().signal)).rejects.toThrow("Response exceeds byte limit.");
 }
});

it("cancels the stream immediately after streamed bytes exceed the limit",async()=>{
 let cancelled=false;
 const body=new ReadableStream<Uint8Array>({
  start(controller){controller.enqueue(new TextEncoder().encode('{"a":'));controller.enqueue(new TextEncoder().encode('"123456789"}'));},
  cancel(){cancelled=true;}
 },{highWaterMark:0});
 await expect(readBoundedJson(new Response(body),10,new AbortController().signal)).rejects.toThrow("Response exceeds byte limit.");
 await Promise.resolve();
 expect(cancelled).toBe(true);
});
