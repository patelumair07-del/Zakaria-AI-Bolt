
import {describe,it,expect} from "vitest";
import {LOCAL_RECORDS,readInventory,privacyDiagnostic} from "./dataInventory";
describe("Read-only known-record inventory",()=>{
 it("preserves eight supported encrypted vault categories and unique known keys",()=>{expect(LOCAL_RECORDS.filter(x=>x.vault)).toHaveLength(8);expect(new Set(LOCAL_RECORDS.map(x=>x.key)).size).toBe(LOCAL_RECORDS.length)});
 it("includes the new Dawah conversation record as vault eligible",()=>{expect(LOCAL_RECORDS.find(x=>x.key==="zakaria_dawah_conversation_v1")?.vault).toBe(true)});
 it("does not expose raw data or key identities",()=>{const secret="private test value";const result=readInventory({getItem:()=>secret});expect(result.every(r=>r.presence==="present")).toBe(true);expect(JSON.stringify(result)).not.toContain(secret);expect(JSON.stringify(result)).not.toContain("zakaria_")});
 it("distinguishes absent from inaccessible records",()=>{expect(readInventory({getItem:()=>null}).every(r=>r.presence==="absent")).toBe(true);expect(readInventory({getItem:()=>{throw Error("private failure")}}).every(r=>r.presence==="unavailable")).toBe(true)});
 it("exports a static checklist without record values",()=>{expect(privacyDiagnostic()).toContain("no account isolation certification");expect(privacyDiagnostic()).not.toContain("zakaria_")});
});
