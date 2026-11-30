
import {describe,it,expect} from "vitest";
import {GASHT_VARIANTS,PACKING_ITEMS,agendaDraft,packingDraft} from "./dawahDrafts";
describe("Personal Dawah preparation drafts",()=>{
 it("keeps three independent optional template variants",()=>expect(Object.values(GASHT_VARIANTS).every(tasks=>tasks.length===3)).toBe(true));
 it("requires a topic and bounds private agenda fields",()=>{expect(()=>agendaDraft(" ","","")).toThrow();expect(()=>agendaDraft("Topic","x".repeat(1201),"")).toThrow();expect(agendaDraft(" Topic ","Question","Action")).toContain("not an official agenda")});
 it("exports personal packing status without confirming travel",()=>{const draft=packingDraft(PACKING_ITEMS.map((_,i)=>i===0));expect(draft).toContain("[x] "+PACKING_ITEMS[0]);expect(draft).toContain("[ ] "+PACKING_ITEMS[1]);expect(draft).toContain("no travel or participation is confirmed");expect(()=>packingDraft([])).toThrow()});
});
