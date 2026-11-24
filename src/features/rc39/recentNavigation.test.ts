
import {describe,it,expect} from "vitest";
import {recordVisit,HISTORY_OPT_IN} from "./recentNavigation";
import {RECENT_KEY} from "../rc32/quickPrefs";
function store(){const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}}
describe("Opt-in local route history",()=>{
 it("does not record visits without explicit opt in",()=>{const s=store();expect(recordVisit(s,"/ask")).toBe(false);expect(s.getItem(RECENT_KEY)).toBeNull()});
 it("records canonical IDs and ignores home and unknown paths",()=>{const s=store();s.setItem(HISTORY_OPT_IN,"true");expect(recordVisit(s,"/ask")).toBe(true);expect(recordVisit(s,"/daily-reflection")).toBe(true);expect(recordVisit(s,"/backup")).toBe(true);expect(recordVisit(s,"/")).toBe(false);expect(recordVisit(s,"/unknown")).toBe(false);expect(JSON.parse(s.getItem(RECENT_KEY)!)).toEqual(["help","daily-deen","chat"])});
 it("does not repair corrupt records or duplicate top visit",()=>{const s=store();s.setItem(HISTORY_OPT_IN,"true");s.setItem(RECENT_KEY,"{bad");expect(recordVisit(s,"/ask")).toBe(false);expect(s.getItem(RECENT_KEY)).toBe("{bad");s.setItem(RECENT_KEY,'["chat"]');expect(recordVisit(s,"/ask")).toBe(false)});
});
