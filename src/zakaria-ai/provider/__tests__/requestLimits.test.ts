
import {describe,it,expect} from "vitest";
import {makeChatPayload,MAX_REQUEST_BYTES,MAX_CHAT_LENGTH} from "../requestLimits";
import type {ChatMessage} from "../../../features/chat/types";
const message=(i:number,content:string):ChatMessage=>({id:String(i),role:"user",status:"demo",content,timestamp:i});
describe("Client and Edge request contract",()=>{
 it("rejects blank and overlong input before transport",()=>{expect(()=>makeChatPayload(" ")).toThrow();expect(()=>makeChatPayload("x".repeat(MAX_CHAT_LENGTH+1))).toThrow()});
 it("keeps the latest twenty turns within per-message limit",()=>{const body=JSON.parse(makeChatPayload("question",Array.from({length:30},(_,i)=>message(i,"x".repeat(3000)))));expect(body.history).toHaveLength(20);expect(body.history.every((m:ChatMessage)=>m.content.length===2000)).toBe(true)});
 it("enforces UTF-8 serialized byte limit even for multi-byte or escaped characters",()=>{for(const content of ["界".repeat(2000),"\u0000".repeat(2000)]){const raw=makeChatPayload("question",Array.from({length:20},(_,i)=>message(i,content)));expect(new TextEncoder().encode(raw).byteLength).toBeLessThanOrEqual(MAX_REQUEST_BYTES);expect(JSON.parse(raw).history.length).toBeGreaterThan(0)}});
});
