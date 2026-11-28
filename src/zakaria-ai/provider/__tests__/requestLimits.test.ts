
import {describe,it,expect} from "vitest";
import {makeChatPayload,MAX_REQUEST_BYTES,MAX_CHAT_LENGTH} from "../requestLimits";
import type {ChatMessage} from "../../../features/chat/types";
const message=(i:number,content:string):ChatMessage=>({id:String(i),role:"user",status:"demo",content,timestamp:i});
describe("Client and Edge request contract",()=>{
 it("rejects blank and overlong input before transport",()=>{expect(()=>makeChatPayload(" ")).toThrow();expect(()=>makeChatPayload("x".repeat(MAX_CHAT_LENGTH+1))).toThrow()});
 it("keeps the latest twenty turns within per-message limit",()=>{const body=JSON.parse(makeChatPayload("question",Array.from({length:30},(_,i)=>message(i,"x".repeat(3000)))));expect(body.history).toHaveLength(20);expect(body.history.every((m:ChatMessage)=>m.content.length===2000)).toBe(true)});
 it("enforces UTF-8 serialized byte limit even for multi-byte or escaped characters",()=>{for(const content of ["界".repeat(2000),"\u0000".repeat(2000)]){const raw=makeChatPayload("question",Array.from({length:20},(_,i)=>message(i,content)));expect(new TextEncoder().encode(raw).byteLength).toBeLessThanOrEqual(MAX_REQUEST_BYTES);expect(JSON.parse(raw).history.length).toBeGreaterThan(0)}});
});

describe("Explicit conversation context projection",()=>{
 const typed=(role:"user"|"assistant",status:ChatMessage["status"],content:string,id:string):ChatMessage=>({id,role,status,content,timestamp:1});
 it("forwards user messages and live assistant replies but excludes demo, error and loading replies",()=>{
  const body=JSON.parse(makeChatPayload("current question",[
   typed("user","demo","earlier question","u1"),
   typed("assistant","demo","offline demonstration","a1"),
   typed("assistant","live","live answer","a2"),
   typed("assistant","error","failed request","a3"),
   typed("assistant","loading","","a4"),
  ]));
  expect(body.history).toEqual([{role:"user",content:"earlier question"},{role:"assistant",content:"live answer"}]);
  expect(body.message).toBe("current question");
 });
 it("keeps only the latest twenty eligible messages",()=>{
  const history=Array.from({length:24},(_,i)=>typed("user","demo","question "+i,"u"+i));
  const body=JSON.parse(makeChatPayload("current",history));
  expect(body.history).toHaveLength(20);
  expect(body.history[0].content).toBe("question 4");
  expect(body.history[19].content).toBe("question 23");
 });
 it("does not mutate the original message history",()=>{
  const history=[typed("user","demo"," earlier ","u1")],before=JSON.stringify(history);
  makeChatPayload("current",history);
  expect(JSON.stringify(history)).toBe(before);
 });
});

describe("Teaching mode request contract",()=>{
 it("sends only a supported mode and defaults to balanced",()=>{
  expect(JSON.parse(makeChatPayload("question")).responseMode).toBe("balanced");
  for(const mode of ["balanced","explain","simplify","quiz","revision","compare","vocabulary"]){
   expect(JSON.parse(makeChatPayload("question",[],mode as never)).responseMode).toBe(mode);
  }
 });
 it("rejects unknown or prompt-injection-like mode values",()=>{
  for(const mode of ["system","ignore safety","",null,{}]){
   expect(()=>makeChatPayload("question",[],mode as never)).toThrow("Unsupported response mode.");
  }
 });
});
