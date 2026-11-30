import {describe,it,expect} from "vitest";
import {readRoutes,writeRoutes,nextPins,nextRecent,PIN_KEY,RECENT_KEY} from "./quickPrefs";
import {RC31_ROUTE_IDS} from "./route-registry";
function storage(initial:Record<string,string>={}){
 const map=new Map(Object.entries(initial));
 return {map,getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value)},removeItem:(key:string)=>{map.delete(key)}};
}
describe("RC13 legacy Quick Find preference compatibility",()=>{
 it("reads original key and trims unknown IDs without overwriting",()=>{
  const s=storage({[PIN_KEY]:JSON.stringify(["chat","missing-id","chat","learning-goals"])});
  const result=readRoutes(s,PIN_KEY,6);
  expect(result.items).toEqual(["chat","learning-goals"]);
  expect(s.map.get(PIN_KEY)).toContain("missing-id");
 });
 it("preserves six-pin and seven-recent limits",()=>{
  expect(nextPins(["chat"],"home")).toEqual(["chat","home"]);
  expect(nextPins(["chat","home"],"chat")).toEqual(["home"]);
  expect(()=>nextPins(RC31_ROUTE_IDS.slice(0,6),"help")).toThrow(/Six pinned/);
  expect(nextRecent(RC31_ROUTE_IDS.slice(0,7),"help")).toHaveLength(7);
 });
 it("does not overwrite conflicting navigation across tabs",()=>{
  const s=storage({[PIN_KEY]:'["chat"]'});
  expect(()=>writeRoutes(s,PIN_KEY,["home"],'["help"]',6)).toThrow(/another tab/);
  expect(s.getItem(PIN_KEY)).toBe('["chat"]');
 });
 it("treats unreadable preference state as blocked, not empty overwrite",()=>{
  const s=storage({[RECENT_KEY]:"{bad"});
  const v=readRoutes(s,RECENT_KEY,7);
  expect(v.blocked).toBe(true);
  expect(()=>writeRoutes(s,RECENT_KEY,["home"],v.raw,7)).toThrow();
  expect(s.getItem(RECENT_KEY)).toBe("{bad");
 });
 it("restores an existing original value when readback fails once",()=>{
  const map=new Map<string,string>([[PIN_KEY,'["chat"]']]);
  let reads=0;
  const s={
   getItem:(key:string)=>{reads++;if(reads===2)return "[\"tampered\"]";return map.get(key)??null},
   setItem:(key:string,val:string)=>{map.set(key,val)},
   removeItem:(key:string)=>{map.delete(key)}
  };
  expect(()=>writeRoutes(s,PIN_KEY,["home"],'["chat"]',6)).toThrow(/restored/);
  expect(map.get(PIN_KEY)).toBe('["chat"]');
 });
 it("rolls back a new preference key if verified write fails",()=>{
  const map=new Map<string,string>();
  let reads=0;
  const s={
   getItem:(key:string)=>{reads++;if(reads===2)return "other";return map.get(key)??null},
   setItem:(key:string,val:string)=>{map.set(key,val)},
   removeItem:(key:string)=>{map.delete(key)}
  };
  expect(()=>writeRoutes(s,RECENT_KEY,["home"],null,7)).toThrow(/restored/);
  expect(map.has(RECENT_KEY)).toBe(false);
 });
 it("does not overwrite a concurrent newer preference on rollback",()=>{
  const map=new Map<string,string>([[PIN_KEY,'["chat"]']]);
  let reads=0;
  const s={
   getItem:(key:string)=>{reads++;if(reads===2)map.set(key,'["help"]');return map.get(key)??null},
   setItem:(key:string,val:string)=>{map.set(key,val)},
   removeItem:(key:string)=>{map.delete(key)}
  };
  expect(()=>writeRoutes(s,PIN_KEY,["home"],'["chat"]',6)).toThrow(/recovery could not be verified/);
  expect(map.get(PIN_KEY)).toBe('["help"]');
 });
 it("writes and confirms exact saved format",()=>{
  const s=storage();const raw=writeRoutes(s,PIN_KEY,["home","chat"],null,6);
  expect(raw).toBe('["home","chat"]');
  expect(readRoutes(s,PIN_KEY,6).items).toEqual(["home","chat"]);
 });
});
